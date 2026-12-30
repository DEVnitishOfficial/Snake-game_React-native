// Runs the real server on this computer and plays over real connections. With
// ROOMS_URL=wss://... it plays on that server instead, such as the live one.
// room.test.ts covers the rules; this checks the Cloudflare side works.

import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';

import { unstable_startWorker as startWorker } from 'wrangler';

let worker;
let baseUrl;

before(async () => {
  baseUrl = process.env.ROOMS_URL;
  if (baseUrl) return;
  worker = await startWorker({
    config: 'wrangler.jsonc',
    dev: { server: { port: 0 }, inspector: false, logLevel: 'error' },
  });
  await worker.ready;
  baseUrl = String(await worker.url).replace('http', 'ws').replace(/\/$/, '');
});
after(() => worker?.dispose());

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

class Player {
  inbox = [];
  arrivals = [];
  static async join(name, code = '', key) {
    const player = new Player();
    const socket = new WebSocket(`${baseUrl}/rooms${code && `/${code}`}`);
    player.socket = socket;
    player.closed = new Promise((resolve) => socket.addEventListener('close', resolve));
    socket.addEventListener('message', ({ data }) => {
      player.inbox.push(JSON.parse(data));
      player.arrivals.push(performance.now());
    });
    await new Promise((resolve, reject) => {
      socket.addEventListener('open', resolve);
      socket.addEventListener('error', () => reject(new Error('Could not connect')));
    });
    player.say({ type: 'join', name, skin: { kind: 'cobra', color: 'blue' }, key });
    player.pinging = setInterval(() => player.say({ type: 'ping' }), 3000);
    player.closed.then(() => clearInterval(player.pinging));
    return player;
  }
  say(message) {
    if (this.socket.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify(message));
  }
  last(type) {
    return this.inbox.findLast((message) => message.type === type);
  }
  async until(check, ms = 5000) {
    const end = Date.now() + ms;
    while (!check(this)) {
      if (Date.now() > end) throw new Error(`Timed out. Last: ${JSON.stringify(this.inbox.at(-1))}`);
      await wait(10);
    }
    return this;
  }
  get room() {
    return this.last('room')?.room;
  }
  hangUp() {
    this.socket.close();
    return this.closed;
  }
}

async function openRoom(...names) {
  const host = await Player.join(names[0]);
  await host.until((p) => p.room);
  const guests = [];
  for (const name of names.slice(1)) guests.push(await Player.join(name, host.room.code));
  await host.until((p) => p.room.members.length === names.length);
  return [host, ...guests];
}

describe('rooms', { concurrency: true }, () => {
  it('lets 8 friends play until time runs out, at a steady speed', async () => {
    const players = await openRoom(...'ABCDEFGH');
    const ninth = await Player.join('I', players[0].room.code);
    await ninth.until((p) => p.last('error')?.reason === 'full');

    players[0].say({ type: 'settings', durationMs: 30_000, tickMs: 125 });
    players[0].say({ type: 'start' });
    await players[7].until((p) => p.room.phase === 'playing');
    await wait(1000);
    players[0].say({ type: 'turn', direction: 'down' });
    // The others go straight on, through the walls. One gives up.
    const quitter = players.splice(6, 1)[0];
    quitter.say({ type: 'leave' });
    for (const player of players) await player.until((p) => p.room.phase === 'over', 40_000);

    const { winners } = players[0].last('game').game.result;
    assert.ok(winners.length > 0);
    for (const player of players) {
      const outs = player.inbox.flatMap((m) => m.events ?? []).filter((e) => e.type === 'out');
      assert.deepEqual(outs, [{ type: 'out', playerId: 'p7', reason: 'left' }]);
      assert.deepEqual(player.last('game').game.result.winners, winners);
    }

    const { inbox, arrivals } = players.at(-1);
    const times = arrivals.filter((_, i) => inbox[i].type === 'game').slice(1);
    const gaps = times.slice(1).map((time, i) => time - times[i]);
    const average = gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length;
    const biggest = Math.max(...inbox.map((message) => JSON.stringify(message).length));
    console.log(
      `ticks ${gaps.length}, average ${average.toFixed(1)} ms, ` +
        `longest ${Math.max(...gaps).toFixed(1)} ms, biggest message ${biggest} bytes`,
    );
    assert.ok(Math.abs(average - 125) < 10, `average gap was ${average}`);
    await Promise.all(players.map((player) => player.hangUp()));
  });

  it('says when a code belongs to no room', async () => {
    for (const code of ['ZZZZZ', 'nonsense']) {
      const player = await Player.join('A', code);
      await player.until((p) => p.last('error')?.reason === 'notFound');
      await player.closed;
    }
  });

  it('accepts a code in small letters and keeps rooms apart', async () => {
    const [first] = await openRoom('A');
    const [second] = await openRoom('B');
    assert.notEqual(first.room.code, second.room.code);
    const guest = await Player.join('C', first.room.code.toLowerCase());
    await guest.until((p) => p.room);
    assert.deepEqual(guest.room.members.map(({ name }) => name), ['A', 'C']);
    assert.equal(second.room.members.length, 1);
    await Promise.all([first, second, guest].map((player) => player.hangUp()));
  });

  it('keeps the room while its only player is in another app to share the code', async () => {
    const [host] = await openRoom('A');
    const { code } = host.room;
    await host.hangUp();
    await wait(30_000);
    const back = await Player.join('A', code, host.last('welcome').key);
    await back.until((p) => p.last('welcome') ?? p.last('error'));
    assert.equal(back.last('welcome')?.id, 'p1');
    await back.hangUp();
  });

  it('closes the room once everyone has left', async () => {
    const [host, guest] = await openRoom('A', 'B');
    const { code } = host.room;
    host.say({ type: 'leave' });
    guest.say({ type: 'leave' });
    await Promise.all([host.closed, guest.closed]);
    const late = await Player.join('C', code);
    await late.until((p) => p.last('error')?.reason === 'notFound');
  });
});
