import { COUNTDOWN_MS } from '../../../src/features/snake/constants';
import {
  type ClientMessage,
  DEFAULT_GROUP,
  type ServerMessage,
} from '../../../src/features/snake/group-protocol';
import { DEFAULT_SKIN } from '../../../src/features/snake/skins';
import {
  IDLE_ROOM_MS,
  JOIN_WITHIN_MS,
  KEEP_PLACE_MS,
  Room,
  SILENT_MS,
} from '../room';

type Of<T extends ServerMessage['type']> = ServerMessage & { type: T };

/** A pretend phone. */
class Phone {
  inbox: ServerMessage[] = [];
  closed = false;
  constructor(private world: World) {}

  send(message: ServerMessage) {
    this.inbox.push(message);
  }
  close() {
    this.closed = true;
  }

  say(message: ClientMessage) {
    this.world.room.receive(this, JSON.stringify(message), this.world.now);
  }
  last<T extends ServerMessage['type']>(type: T): Of<T> {
    const found = this.inbox.filter((message): message is Of<T> => message.type === type).at(-1);
    if (!found) throw new Error(`No ${type} message`);
    return found;
  }
  get view() {
    return this.last('room').room;
  }
  get names() {
    return this.view.members.map(({ name }) => name);
  }
  get outs() {
    return this.inbox.flatMap((message) =>
      message.type === 'game' ? message.events.filter(({ type }) => type === 'out') : [],
    );
  }
}

/** A room with a clock we can turn by hand. */
class World {
  now = 1_000_000;
  room = new Room('K7PQ2', this.now, { random: () => 0 });
  /** These answer like a real app, so they are not taken for disconnected. */
  awake: Phone[] = [];

  connect() {
    const phone = new Phone(this);
    this.room.connect(phone, this.now);
    return phone;
  }
  join(name: string, key?: string) {
    const phone = this.connect();
    phone.say({ type: 'join', name, skin: DEFAULT_SKIN, key });
    this.awake.push(phone);
    return phone;
  }
  sleep(phone: Phone) {
    this.awake = this.awake.filter((other) => other !== phone);
  }
  hangUp(phone: Phone) {
    this.sleep(phone);
    this.room.disconnect(phone, this.now);
  }
  pass(ms: number) {
    const end = this.now + ms;
    let nextPingAt = this.now;
    while (true) {
      const next = Math.min(this.room.nextUpdateAt, nextPingAt);
      if (next > end) break;
      this.now = Math.max(this.now, next);
      if (this.now >= nextPingAt) {
        for (const phone of this.awake) if (!phone.closed) phone.say({ type: 'ping' });
        nextPingAt += 3000;
      }
      if (this.now >= this.room.nextUpdateAt) this.room.update(this.now);
    }
    this.now = end;
  }
}

function roomOf(...names: string[]) {
  const world = new World();
  return { world, phones: names.map((name) => world.join(name)) };
}

const TICK = 180;
/** Long enough for time to run out. */
const FULL_GAME = DEFAULT_GROUP.durationMs + TICK;

describe('joining', () => {
  it('shows everyone who is in, with the first player as host', () => {
    const { phones } = roomOf('Asha', 'Ravi', 'Meera');
    for (const phone of phones) {
      expect(phone.names).toEqual(['Asha', 'Ravi', 'Meera']);
      expect(phone.view).toMatchObject({ code: 'K7PQ2', phase: 'lobby', hostId: 'p1' });
    }
    expect(phones.map((phone) => phone.last('welcome').id)).toEqual(['p1', 'p2', 'p3']);
  });

  it('never shows anyone the key of another player', () => {
    const { phones } = roomOf('Asha', 'Ravi');
    const key = phones[0].last('welcome').key;
    expect(JSON.stringify(phones[1].inbox)).not.toContain(key);
  });

  it('tells two players with the same name apart', () => {
    expect(roomOf('Ravi', 'ravi', 'RAVI').phones[0].names).toEqual(['Ravi', 'ravi 2', 'RAVI 3']);
  });

  it('gives every snake its own color, keeping the chosen one if it is free', () => {
    const { phones } = roomOf(...'abcdefgh');
    const colors = phones[0].view.members.map(({ skin }) => skin.color);
    expect(colors[0]).toBe(DEFAULT_SKIN.color);
    expect(new Set(colors).size).toBe(8);
  });

  it('refuses a ninth player and an empty name', () => {
    const { world, phones } = roomOf(...'abcdefgh');
    const ninth = world.join('i');
    expect(ninth.last('error').reason).toBe('full');
    expect(ninth.closed).toBe(true);
    expect(phones[0].names).toHaveLength(8);
    expect(roomOf('a', '  ').phones[1].last('error').reason).toBe('badName');
  });

  it('refuses new players during a game but not after it', () => {
    const { world, phones } = roomOf('Asha', 'Ravi');
    phones[0].say({ type: 'start' });
    expect(world.join('Late').last('error').reason).toBe('started');
    world.pass(COUNTDOWN_MS + FULL_GAME);
    expect(phones[0].view.phase).toBe('over');
    expect(world.join('Late').names).toContain('Late');
  });

  it('drops a connection that never joins', () => {
    const { world } = roomOf('Asha');
    const silent = world.connect();
    world.pass(JOIN_WITHIN_MS + 1000);
    expect(silent.closed).toBe(true);
  });
});

describe('the host', () => {
  it('alone can choose settings and start', () => {
    const { phones } = roomOf('Asha', 'Ravi');
    const settings = { durationMs: 60_000, tickMs: 250 };
    phones[1].say({ type: 'settings', ...settings });
    phones[1].say({ type: 'start' });
    expect(phones[0].view.settings).not.toEqual(settings);
    expect(phones[0].view.phase).toBe('lobby');

    phones[0].say({ type: 'settings', ...settings });
    phones[0].say({ type: 'start' });
    expect(phones[1].view).toMatchObject({ settings, phase: 'countdown' });
  });

  it('can change two settings without waiting for an answer in between', () => {
    const { phones } = roomOf('Asha', 'Ravi');
    phones[0].say({ type: 'settings', durationMs: 600_000 });
    phones[0].say({ type: 'settings', tickMs: 125 });
    expect(phones[1].view.settings).toEqual({ durationMs: 600_000, tickMs: 125 });
  });

  it('cannot start alone, or change the settings of a running game', () => {
    const { world, phones } = roomOf('Asha');
    phones[0].say({ type: 'start' });
    expect(phones[0].view.phase).toBe('lobby');
    world.join('Ravi');
    phones[0].say({ type: 'start' });
    phones[0].say({ type: 'settings', durationMs: 30_000, tickMs: 300 });
    expect(phones[0].view.settings.tickMs).toBe(TICK);
  });

  it('is replaced when they leave', () => {
    const { phones } = roomOf('Asha', 'Ravi', 'Meera');
    phones[0].say({ type: 'leave' });
    expect(phones[0].closed).toBe(true);
    expect(phones[1].view.hostId).toBe('p2');
    expect(phones[1].names).toEqual(['Ravi', 'Meera']);
  });
});

describe('a game', () => {
  it('counts down, then moves once per tick', () => {
    const { world, phones } = roomOf('Asha', 'Ravi');
    phones[0].say({ type: 'start' });
    world.pass(COUNTDOWN_MS - 1);
    expect(phones[1].view.phase).toBe('countdown');
    const before = phones[1].last('game').game;
    world.pass(1 + 5 * TICK);
    expect(phones[1].view.phase).toBe('playing');
    const after = phones[1].last('game').game;
    expect(before.remainingMs - after.remainingMs).toBe(5 * TICK);
    expect(after.players[0].cells[0] - before.players[0].cells[0]).toBe(5);
  });

  it('tells everyone who went out and how, and who won', () => {
    const { world, phones } = roomOf('Asha', 'Ravi', 'Meera');
    phones[0].say({ type: 'start' });
    world.pass(COUNTDOWN_MS);
    // Ravi eats the two foods in the top left corner, then curls into his own body.
    const route = [['up', 14], ['left', 16], ['down', 1], ['right', 1], ['up', 1]] as const;
    for (const [direction, ticks] of route) {
      phones[1].say({ type: 'turn', direction });
      world.pass(ticks * TICK);
    }
    const ravi = { type: 'out', playerId: 'p2', reason: 'bitSelf' };
    for (const phone of phones) expect(phone.outs).toEqual([ravi]);
    expect(phones[0].view.phase).toBe('playing');

    phones[2].say({ type: 'leave' });
    for (const phone of phones.slice(0, 2)) {
      expect(phone.outs).toEqual([ravi, { type: 'out', playerId: 'p3', reason: 'left' }]);
      expect(phone.last('game').game.result?.winners).toEqual(['p1']);
      expect(phone.view.phase).toBe('over');
    }
  });

  it('can be played again with the same friends', () => {
    const { world, phones } = roomOf('Asha', 'Ravi');
    phones[0].say({ type: 'start' });
    world.pass(COUNTDOWN_MS + FULL_GAME);
    phones[0].say({ type: 'start' });
    expect(phones[1].view.phase).toBe('countdown');
    expect(phones[1].last('game').game.result).toBeNull();
  });

  it('keeps the name of someone who quit until the next game', () => {
    const { world, phones } = roomOf('Asha', 'Ravi', 'Meera');
    phones[0].say({ type: 'start' });
    world.pass(COUNTDOWN_MS);
    phones[2].say({ type: 'leave' });
    expect(phones[0].outs).toEqual([{ type: 'out', playerId: 'p3', reason: 'left' }]);
    expect(phones[0].view.members[2]).toMatchObject({ name: 'Meera', left: true });

    world.pass(FULL_GAME);
    phones[0].say({ type: 'start' });
    expect(phones[0].names).toEqual(['Asha', 'Ravi']);
  });

  it('ends if everyone else quits during the countdown', () => {
    const { phones } = roomOf('Asha', 'Ravi');
    phones[0].say({ type: 'start' });
    phones[1].say({ type: 'leave' });
    expect(phones[0].view.phase).toBe('over');
    expect(phones[0].last('game').game.result?.winners).toEqual(['p1']);
  });

  it('does not race to catch up after the server was stuck', () => {
    const { world, phones } = roomOf('Asha', 'Ravi');
    phones[0].say({ type: 'start' });
    world.pass(COUNTDOWN_MS + TICK);
    const before = phones[0].last('game').game.remainingMs;
    world.now += 5000;
    world.room.update(world.now);
    expect(before - phones[0].last('game').game.remainingMs).toBe(TICK);
  });
});

describe('losing connection', () => {
  it('gives a player their place back with the key', () => {
    const { world, phones } = roomOf('Asha', 'Ravi', 'Meera');
    phones[0].say({ type: 'start' });
    world.pass(COUNTDOWN_MS);
    world.hangUp(phones[1]);
    expect(phones[0].view.members[1].away).toBe(true);
    world.pass(TICK);

    const back = world.join('Ravi', phones[1].last('welcome').key);
    expect(back.last('welcome').id).toBe('p2');
    expect(back.last('game').game.players).toHaveLength(3);
    expect(phones[0].view.members[1].away).toBe(false);
    expect(phones[0].names).toEqual(['Asha', 'Ravi', 'Meera']);
  });

  it('moves a player to their newest connection', () => {
    const { world, phones } = roomOf('Asha', 'Ravi');
    const second = world.join('Ravi', phones[1].last('welcome').key);
    expect(phones[1].last('error').reason).toBe('replaced');
    world.room.disconnect(phones[1], world.now);
    expect(second.view.members[1].away).toBe(false);
  });

  it('notices a silent phone, and its return', () => {
    const { world, phones } = roomOf('Asha', 'Ravi');
    world.sleep(phones[1]);
    world.pass(SILENT_MS + 1000);
    expect(phones[0].view.members[1].away).toBe(true);
    phones[1].say({ type: 'ping' });
    expect(phones[0].view.members[1].away).toBe(false);
  });

  it('keeps a place in the lobby for a while, then passes the host on', () => {
    const { world, phones } = roomOf('Asha', 'Ravi');
    world.hangUp(phones[0]);
    world.pass(KEEP_PLACE_MS - 1000);
    expect(phones[1].names).toEqual(['Asha', 'Ravi']);
    world.pass(2000);
    expect(phones[1].names).toEqual(['Ravi']);
    expect(phones[1].view.hostId).toBe('p2');
  });
});

describe('closing', () => {
  it('is empty once the last player has left', () => {
    const { world, phones } = roomOf('Asha');
    world.hangUp(phones[0]);
    expect(world.room.isEmpty).toBe(false);
    world.pass(KEEP_PLACE_MS + 1000);
    expect(world.room.isEmpty).toBe(true);
  });

  it('closes a room nobody uses', () => {
    const { world, phones } = roomOf('Asha', 'Ravi');
    world.pass(IDLE_ROOM_MS + 1000);
    expect(phones.map((phone) => phone.last('error').reason)).toEqual(['closed', 'closed']);
    expect(world.room.isEmpty).toBe(true);
  });
});

describe('bad behaviour', () => {
  it('ignores nonsense and drops floods and huge messages', () => {
    const { world, phones } = roomOf('Asha', 'Ravi', 'Meera');
    world.room.receive(phones[0], '{"type":', world.now);
    expect(phones[0].closed).toBe(false);
    for (let i = 0; i < 50; i++) phones[1].say({ type: 'ping' });
    expect(phones[1].closed).toBe(true);
    world.room.receive(phones[2], 'x'.repeat(2000), world.now);
    expect(phones[2].closed).toBe(true);
  });
});
