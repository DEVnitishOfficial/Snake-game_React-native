// The app's end of a room: connects, stays connected, and keeps the latest
// state the server sent. No React here; use-room.ts connects it to a screen.
//
// Phones lose connections all the time (lifts, tunnels, opening another app), so
// most of this file is about noticing that quickly and getting back in.

import type { GroupEvent } from './group-engine';
import type {
  ClientMessage,
  ErrorReason,
  PackedGame,
  RoomView,
  ServerMessage,
} from './group-protocol';
import type { Skin } from './skins';

export type RoomState = {
  status: 'connecting' | 'joined' | 'reconnecting' | 'failed';
  /** Why it failed. 'offline' = the server can't be reached. */
  error: ErrorReason | 'offline' | null;
  myId: string | null;
  room: RoomView | null;
  game: PackedGame | null;
};

type Options = {
  serverUrl: string;
  name: string;
  skin: Skin;
  /** Without a code, the server opens a new room. */
  code?: string;
  /** From an earlier visit to this room, to get the same place back. */
  key?: string;
  /** Called when there is a place to remember, or null when there is none. */
  onSeat?: (seat: { code: string; key: string } | null) => void;
};

const PING_EVERY_MS = 3000;
/** The server answers every ping. Quiet for this long = the connection is dead. */
const SILENT_MS = 8000;
const FIRST_RETRY_MS = 500;
const SLOWEST_RETRY_MS = 4000;
/** How long to keep trying to get in. */
const GIVE_UP_JOINING_MS = 10_000;
/** The server keeps a place for about a minute, so trying longer is pointless. */
const GIVE_UP_REJOINING_MS = 60_000;

const START: RoomState = {
  status: 'connecting',
  error: null,
  myId: null,
  room: null,
  game: null,
};

export class RoomClient {
  private state = START;
  private listeners = new Set<() => void>();
  private eventListeners = new Set<(events: GroupEvent[]) => void>();
  private socket: WebSocket | null = null;
  private code: string | undefined;
  private key: string | undefined;
  private retries = 0;
  private giveUpAt = 0;
  private lastHeardAt = 0;
  private retryTimer: ReturnType<typeof setTimeout> | undefined;
  private pingTimer: ReturnType<typeof setInterval> | undefined;

  constructor(private options: Options) {
    this.code = options.code;
    this.key = options.key;
  }

  getState = () => this.state;

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  /** For one-off things such as sounds. Everything lasting is in the state. */
  subscribeEvents = (listener: (events: GroupEvent[]) => void) => {
    this.eventListeners.add(listener);
    return () => {
      this.eventListeners.delete(listener);
    };
  };

  /** Go in. Also used to try again after it failed. */
  open() {
    this.stop();
    this.state = START;
    this.giveUpAt = Date.now() + GIVE_UP_JOINING_MS;
    this.pingTimer = setInterval(() => this.checkConnection(), PING_EVERY_MS);
    this.connect();
    this.notify();
  }

  /** Leave for good: the place goes to someone else. */
  leave() {
    this.send({ type: 'leave' });
    this.stop();
    this.forgetSeat();
  }

  /**
   * Call this when the user returns to the app. The phone stopped our timers
   * meanwhile, so the connection may be long dead without us knowing.
   */
  wake() {
    if (this.state.status === 'failed' || !this.pingTimer) return;
    const isAlive =
      this.socket?.readyState === WebSocket.OPEN && Date.now() - this.lastHeardAt < SILENT_MS;
    if (isAlive) return;
    this.giveUpAt = Date.now() + GIVE_UP_JOINING_MS;
    this.retries = 0;
    if (this.state.status === 'joined') this.set({ status: 'reconnecting' });
    this.connect();
  }

  send(message: ClientMessage) {
    if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify(message));
  }

  private connect() {
    clearTimeout(this.retryTimer);
    this.dropSocket();
    this.lastHeardAt = Date.now();

    const path = this.code ? `/rooms/${this.code}` : '/rooms';
    const socket = new WebSocket(this.options.serverUrl + path);
    this.socket = socket;
    // A replaced connection may still report things. Only the current one counts.
    const ifCurrent = (run: () => void) => () => {
      if (this.socket === socket) run();
    };
    const { name, skin } = this.options;
    socket.onopen = ifCurrent(() => this.send({ type: 'join', name, skin, key: this.key }));
    socket.onclose = ifCurrent(() => this.handleLost());
    socket.onerror = ifCurrent(() => this.handleLost());
    socket.onmessage = ({ data }) => {
      if (this.socket === socket) this.receive(JSON.parse(data) as ServerMessage);
    };
  }

  private receive(message: ServerMessage) {
    this.lastHeardAt = Date.now();
    switch (message.type) {
      case 'welcome':
        this.key = message.key;
        this.retries = 0;
        this.giveUpAt = 0;
        this.set({ myId: message.id });
        break;
      case 'room':
        if (this.code !== message.room.code || this.state.status !== 'joined') {
          this.code = message.room.code;
          if (this.key) this.options.onSeat?.({ code: this.code, key: this.key });
        }
        this.set({ status: 'joined', room: message.room });
        break;
      case 'game':
        this.set({ game: message.game });
        if (message.events.length > 0) {
          for (const listener of this.eventListeners) listener(message.events);
        }
        break;
      case 'error':
        this.fail(message.reason);
        break;
    }
  }

  private checkConnection() {
    if (this.socket && Date.now() - this.lastHeardAt >= SILENT_MS) this.handleLost();
    else this.send({ type: 'ping' });
  }

  private handleLost() {
    this.dropSocket();
    const now = Date.now();
    if (this.state.status === 'joined') {
      this.giveUpAt = now + GIVE_UP_REJOINING_MS;
      this.set({ status: 'reconnecting' });
    }
    if (this.giveUpAt && now >= this.giveUpAt) {
      this.fail('offline');
      return;
    }
    const delay = Math.min(FIRST_RETRY_MS * 2 ** this.retries, SLOWEST_RETRY_MS);
    this.retries += 1;
    clearTimeout(this.retryTimer);
    this.retryTimer = setTimeout(() => this.connect(), delay);
  }

  private fail(error: RoomState['error']) {
    this.stop();
    if (error !== 'offline') this.forgetSeat();
    this.set({ status: 'failed', error });
  }

  private forgetSeat() {
    this.key = undefined;
    this.options.onSeat?.(null);
  }

  private stop() {
    clearTimeout(this.retryTimer);
    clearInterval(this.pingTimer);
    this.pingTimer = undefined;
    this.dropSocket();
  }

  private dropSocket() {
    const { socket } = this;
    this.socket = null;
    socket?.close();
  }

  private set(change: Partial<RoomState>) {
    this.state = { ...this.state, ...change };
    this.notify();
  }

  private notify() {
    for (const listener of this.listeners) listener();
  }
}
