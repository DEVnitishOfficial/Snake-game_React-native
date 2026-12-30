// One room of friends: who is in it, who is the host, and the game they play.
//
// No Cloudflare code here. The room gets connections, messages and the time from
// outside, so tests can run it with fake ones and any host could run it.
// Everything is kept in memory only: when the room closes, the names are gone.

import {
  COUNTDOWN_MS,
  MAX_GROUP_PLAYERS,
  MIN_GROUP_PLAYERS,
} from '../../src/features/snake/constants';
import {
  createGroupGame,
  type GroupEvent,
  type GroupState,
  leaveGroupGame,
  queueGroupTurn,
  setAway,
  startGroupGame,
  tickGroup,
} from '../../src/features/snake/group-engine';
import {
  cleanName,
  type ClientMessage,
  DEFAULT_GROUP,
  type ErrorReason,
  packGame,
  parseClientMessage,
  type RoomMember,
  type RoomPhase,
  type ServerMessage,
} from '../../src/features/snake/group-protocol';
import { COLOR_NAMES, type SnakeColor } from '../../src/features/snake/skins';

const SECOND = 1000;

/** The app pings every few seconds. Quiet for this long = disconnected. */
export const SILENT_MS = 8 * SECOND;
/** Outside a game, a disconnected player keeps their place this long. */
export const KEEP_PLACE_MS = 60 * SECOND;
/** A connection must join a room within this time. */
export const JOIN_WITHIN_MS = 10 * SECOND;
/** A room where no game starts for this long closes, to save the free quota. */
export const IDLE_ROOM_MS = 15 * 60 * SECOND;

const MAX_MESSAGE_LENGTH = 1000;
const MAX_MESSAGES_PER_SECOND = 40;
/** Leaves room for reconnecting players and a few wrong tries. */
const MAX_CONNECTIONS = MAX_GROUP_PLAYERS * 2;
/** Further behind than this, the game carries on from now instead of racing to catch up. */
const MAX_LAG_MS = SECOND;

/** The room's end of one connection. */
export interface Connection {
  send(message: ServerMessage): void;
  close(): void;
}

type Link = {
  connection: Connection;
  openedAt: number;
  lastHeardAt: number;
  member: Member | null;
  secondStartedAt: number;
  messagesThisSecond: number;
};

type Member = RoomMember & {
  key: string;
  link: Link | null;
  awaySince: number;
};

type Options = { random?: () => number; createKey?: () => string };

export class Room {
  private links = new Map<Connection, Link>();
  private members: Member[] = [];
  private hostId = '';
  private settings = DEFAULT_GROUP;
  private phase: RoomPhase = 'lobby';
  private game: GroupState | null = null;
  /** When the countdown ends, or the next move is due. */
  private nextStepAt = 0;
  /** When to look for lost connections and expired places again. */
  private nextCheckAt: number;
  private lastActiveAt: number;
  private joined = 0;
  private random: () => number;
  private createKey: () => string;

  constructor(
    readonly code: string,
    now: number,
    { random = Math.random, createKey = () => crypto.randomUUID() }: Options = {},
  ) {
    this.lastActiveAt = now;
    this.nextCheckAt = now + SECOND;
    this.random = random;
    this.createKey = createKey;
  }

  /** Nobody is here and nobody can come back: the room can be thrown away. */
  get isEmpty() {
    return this.links.size === 0 && this.present().length === 0;
  }

  /** False when there are too many connections already. */
  connect(connection: Connection, now: number): boolean {
    if (this.links.size >= MAX_CONNECTIONS) return false;
    this.links.set(connection, {
      connection,
      openedAt: now,
      lastHeardAt: now,
      member: null,
      secondStartedAt: now,
      messagesThisSecond: 0,
    });
    return true;
  }

  disconnect(connection: Connection, now: number) {
    const link = this.links.get(connection);
    if (!link) return;
    this.links.delete(connection);
    if (link.member) {
      link.member.link = null;
      this.markAway(link.member, now);
    }
  }

  receive(connection: Connection, text: string, now: number) {
    const link = this.links.get(connection);
    if (!link) return;
    if (text.length > MAX_MESSAGE_LENGTH || this.isFlooding(link, now)) {
      this.drop(link, now);
      return;
    }

    const message = parseClientMessage(text);
    if (!message) return;
    link.lastHeardAt = now;

    if (message.type === 'join') {
      if (!link.member) this.join(link, message, now);
      return;
    }
    if (link.member) {
      this.markBack(link.member);
      this.handle(link.member, link, message, now);
    }
  }

  /** Does everything that is due. The caller must call this at nextUpdateAt. */
  update(now: number) {
    this.nextCheckAt = now + SECOND;
    for (const link of [...this.links.values()]) {
      if (!link.member && now - link.openedAt >= JOIN_WITHIN_MS) this.drop(link, now);
      else if (link.member && now - link.lastHeardAt >= SILENT_MS) this.markAway(link.member, now);
    }
    this.advanceGame(now);

    if (this.phase === 'countdown' || this.phase === 'playing') return;
    for (const member of this.present()) {
      if (member.away && now - member.awaySince >= KEEP_PLACE_MS) this.remove(member, now);
    }
    if (now - this.lastActiveAt >= IDLE_ROOM_MS) this.closeForAll();
  }

  get nextUpdateAt(): number {
    const running = this.phase === 'countdown' || this.phase === 'playing';
    return running ? Math.min(this.nextStepAt, this.nextCheckAt) : this.nextCheckAt;
  }

  private join(link: Link, { name, skin, key }: ClientMessage & { type: 'join' }, now: number) {
    const known = key && this.present().find((member) => member.key === key);
    if (known) {
      const old = known.link;
      known.link = link;
      link.member = known;
      if (old) {
        old.member = null;
        this.refuse(old, 'replaced');
      }
      this.markBack(known);
      this.welcome(known);
      return;
    }

    if (this.present().length === 0 && this.joined > 0) return this.refuse(link, 'notFound');
    if (this.phase === 'countdown' || this.phase === 'playing') return this.refuse(link, 'started');
    if (this.present().length >= MAX_GROUP_PLAYERS) return this.refuse(link, 'full');
    const clean = cleanName(name);
    if (!clean) return this.refuse(link, 'badName');

    this.joined += 1;
    const member: Member = {
      id: `p${this.joined}`,
      name: this.uniqueName(clean),
      skin: { ...skin, color: this.freeColor(skin.color) },
      away: false,
      left: false,
      key: this.createKey(),
      link,
      awaySince: 0,
    };
    link.member = member;
    this.members.push(member);
    this.hostId ||= member.id;
    this.lastActiveAt = now;
    this.welcome(member);
  }

  private welcome(member: Member) {
    member.link?.connection.send({ type: 'welcome', id: member.id, key: member.key });
    this.sendRoom();
    // Someone who comes back needs the board at once, also after the game is over.
    if (this.game) {
      member.link?.connection.send({ type: 'game', game: packGame(this.game), events: [] });
    }
  }

  private handle(member: Member, link: Link, message: ClientMessage, now: number) {
    const isHost = member.id === this.hostId;
    const isWaiting = this.phase === 'lobby' || this.phase === 'over';

    switch (message.type) {
      case 'ping':
        link.connection.send({ type: 'pong' });
        break;
      case 'turn':
        if (this.game) this.game = queueGroupTurn(this.game, member.id, message.direction);
        break;
      case 'settings':
        if (!isHost || !isWaiting) break;
        this.settings = {
          durationMs: message.durationMs ?? this.settings.durationMs,
          tickMs: message.tickMs ?? this.settings.tickMs,
        };
        this.lastActiveAt = now;
        this.sendRoom();
        break;
      case 'start':
        if (isHost && isWaiting) this.start(now);
        break;
      case 'leave':
        this.remove(member, now);
        this.links.delete(link.connection);
        link.connection.close();
        break;
    }
  }

  private start(now: number) {
    if (this.present().filter(({ away }) => !away).length < MIN_GROUP_PLAYERS) return;

    this.members = this.present();
    let game = createGroupGame(
      { playerIds: this.members.map(({ id }) => id), ...this.settings },
      this.random,
    );
    for (const { id, away } of this.members) game = setAway(game, id, away);

    this.game = game;
    this.phase = 'countdown';
    this.nextStepAt = now + COUNTDOWN_MS;
    this.lastActiveAt = now;
    this.sendGame([]);
    this.sendRoom();
  }

  private advanceGame(now: number) {
    if (this.phase === 'countdown' && this.game && now >= this.nextStepAt) {
      this.game = startGroupGame(this.game);
      this.phase = 'playing';
      this.nextStepAt += this.game.tickMs;
      this.sendRoom();
    }
    if (now - this.nextStepAt > MAX_LAG_MS) this.nextStepAt = now;

    while (this.phase === 'playing' && this.game && now >= this.nextStepAt) {
      this.nextStepAt += this.game.tickMs;
      this.applyGame(tickGroup(this.game, this.random), now);
    }
  }

  private applyGame({ state, events }: { state: GroupState; events: GroupEvent[] }, now: number) {
    this.game = state;
    this.sendGame(events);
    if (state.status !== 'over' || this.phase === 'over') return;

    this.phase = 'over';
    this.lastActiveAt = now;
    // Anyone still away gets the full time to come back for the next game.
    for (const member of this.present()) if (member.away) member.awaySince = now;
    this.sendRoom();
  }

  private markAway(member: Member, now: number) {
    if (member.away || member.left) return;
    member.away = true;
    member.awaySince = now;
    if (this.game) this.game = setAway(this.game, member.id, true);
    this.sendRoom();
  }

  private markBack(member: Member) {
    if (!member.away) return;
    member.away = false;
    if (this.game) this.game = setAway(this.game, member.id, false);
    this.sendRoom();
  }

  private remove(member: Member, now: number) {
    if (member.link) member.link.member = null;
    member.link = null;
    member.left = true;
    if (this.phase === 'lobby') this.members = this.present();

    if (member.id === this.hostId) {
      const next = this.present().find(({ away }) => !away) ?? this.present()[0];
      this.hostId = next?.id ?? '';
    }
    if (this.game && this.game.status !== 'over') {
      this.applyGame(leaveGroupGame(this.game, member.id), now);
    }
    this.sendRoom();
  }

  private closeForAll() {
    for (const link of [...this.links.values()]) this.refuse(link, 'closed');
    this.members = [];
  }

  private refuse(link: Link, reason: ErrorReason) {
    link.connection.send({ type: 'error', reason });
    this.links.delete(link.connection);
    link.connection.close();
  }

  private drop(link: Link, now: number) {
    this.disconnect(link.connection, now);
    link.connection.close();
  }

  private isFlooding(link: Link, now: number) {
    if (now - link.secondStartedAt >= SECOND) {
      link.secondStartedAt = now;
      link.messagesThisSecond = 0;
    }
    link.messagesThisSecond += 1;
    return link.messagesThisSecond > MAX_MESSAGES_PER_SECOND;
  }

  /** Everyone who is still part of the room, connected or not. */
  private present() {
    return this.members.filter(({ left }) => !left);
  }

  /** A second "Ravi" becomes "Ravi 2", so "Ravi left the game" is never unclear. */
  private uniqueName(name: string): string {
    const taken = new Set(this.members.map((member) => member.name.toLowerCase()));
    let unique = name;
    for (let i = 2; taken.has(unique.toLowerCase()); i++) unique = `${name} ${i}`;
    return unique;
  }

  /** The color they chose, unless a friend already has it. There is one for each player. */
  private freeColor(wanted: SnakeColor): SnakeColor {
    const taken = new Set(this.present().map(({ skin }) => skin.color));
    if (!taken.has(wanted)) return wanted;
    return COLOR_NAMES.find((color) => !taken.has(color)) ?? wanted;
  }

  private sendRoom() {
    this.broadcast({
      type: 'room',
      room: {
        code: this.code,
        phase: this.phase,
        hostId: this.hostId,
        settings: this.settings,
        members: this.members.map(({ id, name, skin, away, left }) => ({
          id,
          name,
          skin,
          away,
          left,
        })),
      },
    });
  }

  private sendGame(events: GroupEvent[]) {
    if (this.game) this.broadcast({ type: 'game', game: packGame(this.game), events });
  }

  private broadcast(message: ServerMessage) {
    for (const { link } of this.members) link?.connection.send(message);
  }
}
