import type { RoomView, ServerMessage } from '../group-protocol';
import { DEFAULT_GROUP } from '../group-protocol';
import { RoomClient } from '../room-client';
import { DEFAULT_SKIN } from '../skins';

class FakeSocket {
  static OPEN = 1;
  static all: FakeSocket[] = [];
  static get latest() {
    return FakeSocket.all[FakeSocket.all.length - 1];
  }
  readyState = 0;
  sent: { type: string; key?: string }[] = [];
  onopen?: () => void;
  onclose?: () => void;
  onerror?: () => void;
  onmessage?: (event: { data: string }) => void;

  constructor(readonly url: string) {
    FakeSocket.all.push(this);
  }
  send(text: string) {
    this.sent.push(JSON.parse(text));
  }
  close() {
    this.readyState = 3;
  }
  open() {
    this.readyState = 1;
    this.onopen?.();
  }
  drop() {
    this.readyState = 3;
    this.onerror?.();
    this.onclose?.();
  }
  say(message: ServerMessage) {
    this.onmessage?.({ data: JSON.stringify(message) });
  }
  letIn() {
    this.open();
    this.say({ type: 'welcome', id: 'p1', key: 'secret' });
    this.say({ type: 'room', room });
  }
}

const room: RoomView = {
  code: 'K7PQ2',
  phase: 'lobby',
  hostId: 'p1',
  settings: DEFAULT_GROUP,
  members: [],
};

const RealSocket = globalThis.WebSocket;
beforeEach(() => {
  jest.useFakeTimers();
  FakeSocket.all = [];
  globalThis.WebSocket = FakeSocket as unknown as typeof WebSocket;
});
afterEach(() => {
  jest.useRealTimers();
  globalThis.WebSocket = RealSocket;
});

function open(options: { code?: string; key?: string } = {}) {
  const onSeat = jest.fn();
  const client = new RoomClient({
    serverUrl: 'ws://x',
    name: 'Asha',
    skin: DEFAULT_SKIN,
    onSeat,
    ...options,
  });
  client.open();
  return { client, onSeat };
}

/** Lets time pass while the server answers every ping. */
function passAnswering(ms: number) {
  for (let i = 0; i < ms; i += 1000) {
    jest.advanceTimersByTime(1000);
    FakeSocket.latest.say({ type: 'pong' });
  }
}

it('opens a new room, and remembers the place', () => {
  const { client, onSeat } = open();
  expect(FakeSocket.latest.url).toBe('ws://x/rooms');
  FakeSocket.latest.letIn();
  expect(FakeSocket.latest.sent[0]).toMatchObject({ type: 'join', name: 'Asha' });
  expect(client.getState()).toMatchObject({ status: 'joined', myId: 'p1', room });
  expect(onSeat).toHaveBeenLastCalledWith({ code: 'K7PQ2', key: 'secret' });
});

it('comes back to the same place after losing the connection', () => {
  const { client } = open();
  FakeSocket.latest.letIn();
  FakeSocket.latest.drop();
  expect(client.getState()).toMatchObject({ status: 'reconnecting', room });

  jest.advanceTimersByTime(500);
  expect(FakeSocket.all).toHaveLength(2);
  expect(FakeSocket.latest.url).toBe('ws://x/rooms/K7PQ2');
  FakeSocket.latest.letIn();
  expect(FakeSocket.latest.sent[0].key).toBe('secret');
  expect(client.getState().status).toBe('joined');
});

it('notices a connection that went silent, but not a healthy one', () => {
  const { client } = open();
  FakeSocket.latest.letIn();
  passAnswering(60_000);
  expect(FakeSocket.all).toHaveLength(1);
  jest.advanceTimersByTime(12_000);
  expect(client.getState().status).toBe('reconnecting');
});

it('gives up when the server cannot be reached, and can try again', () => {
  const { client } = open();
  for (let i = 0; i < 20; i++) {
    FakeSocket.latest.drop();
    jest.advanceTimersByTime(1000);
  }
  expect(client.getState()).toMatchObject({ status: 'failed', error: 'offline' });
  const tries = FakeSocket.all.length;
  jest.advanceTimersByTime(60_000);
  expect(FakeSocket.all).toHaveLength(tries);

  client.open();
  FakeSocket.latest.letIn();
  expect(client.getState()).toMatchObject({ status: 'joined', error: null });
});

it('does not retry when the server says no', () => {
  const { client, onSeat } = open({ code: 'K7PQ2', key: 'old' });
  FakeSocket.latest.open();
  FakeSocket.latest.say({ type: 'error', reason: 'full' });
  FakeSocket.latest.drop();
  jest.advanceTimersByTime(60_000);
  expect(FakeSocket.all).toHaveLength(1);
  expect(client.getState()).toMatchObject({ status: 'failed', error: 'full' });
  expect(onSeat).toHaveBeenLastCalledWith(null);
});

it('reconnects at once when the user returns after a long time', () => {
  const { client } = open();
  FakeSocket.latest.letIn();
  // The phone froze our timers: time passed, but nothing ran.
  jest.setSystemTime(Date.now() + 5 * 60_000);
  client.wake();
  expect(FakeSocket.all).toHaveLength(2);
  FakeSocket.latest.letIn();
  expect(client.getState().status).toBe('joined');
  client.wake();
  expect(FakeSocket.all).toHaveLength(2);
});

it('leaves for good', () => {
  const { client, onSeat } = open();
  FakeSocket.latest.letIn();
  const socket = FakeSocket.latest;
  client.leave();
  expect(socket.sent.at(-1)).toEqual({ type: 'leave' });
  expect(onSeat).toHaveBeenLastCalledWith(null);
  client.wake();
  jest.advanceTimersByTime(60_000);
  expect(FakeSocket.all).toHaveLength(1);
});
