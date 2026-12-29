// The Cloudflare side: finds the right room and passes messages and time to it.
//
//   GET /rooms        opens a new room and connects its first player
//   GET /rooms/K7PQ2  connects to that room
//
// Both are WebSockets. Each room is a Durable Object: a tiny server of its own,
// found by its code. All the rules are in room.ts.

import { DurableObject } from 'cloudflare:workers';

import {
  createRoomCode,
  parseRoomCode,
  type ServerMessage,
} from '../../src/features/snake/group-protocol';
import { type Connection, Room } from './room';

interface Env {
  ROOMS: DurableObjectNamespace<GameRoom>;
}

const CODE_TRIES = 5;

export default {
  async fetch(request, env): Promise<Response> {
    const [, root, codeText, ...rest] = new URL(request.url).pathname.split('/');
    if (root !== 'rooms' || rest.length > 0) return new Response('Not found', { status: 404 });
    if (request.headers.get('Upgrade') !== 'websocket') {
      return new Response('Connect with a WebSocket', { status: 426 });
    }

    if (codeText) {
      const code = parseRoomCode(codeText);
      return code ? connect(env, request, 'join', code) : refuse('notFound');
    }

    for (let i = 0; i < CODE_TRIES; i++) {
      const response = await connect(env, request, 'create', createRoomCode(secureRandom));
      // 409: that code is in use, so try another.
      if (response.status !== 409) return response;
    }
    return new Response('Please try again', { status: 503 });
  },
} satisfies ExportedHandler<Env>;

function connect(env: Env, request: Request, action: 'create' | 'join', code: string) {
  return env.ROOMS.getByName(code).fetch(
    new Request(`https://room/${action}/${code}`, { headers: request.headers }),
  );
}

/** Harder to guess than Math.random, because the code is the only key to a room. */
function secureRandom(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
}

/** Browsers hide HTTP errors on a WebSocket, so the reason is sent as a message. */
function refuse(reason: (ServerMessage & { type: 'error' })['reason']): Response {
  const { 0: client, 1: server } = new WebSocketPair();
  server.accept();
  server.send(JSON.stringify({ type: 'error', reason } satisfies ServerMessage));
  server.close(1000, reason);
  return new Response(null, { status: 101, webSocket: client });
}

/**
 * Keeps its room in memory only and writes nothing to storage. The connections
 * and the timer keep it running; once the room is empty, Cloudflare removes it.
 */
export class GameRoom extends DurableObject<Env> {
  private room: Room | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;

  async fetch(request: Request): Promise<Response> {
    const [, action, code] = new URL(request.url).pathname.split('/');
    if (action === 'create') {
      if (this.room) return new Response(null, { status: 409 });
      this.room = new Room(code, Date.now());
    }
    const { room } = this;
    if (!room) return refuse('notFound');

    const { 0: client, 1: server } = new WebSocketPair();
    const connection: Connection = {
      send: (message) => {
        try {
          server.send(JSON.stringify(message));
        } catch {
          // Already closed. The close event tells the room.
        }
      },
      close: () => {
        try {
          server.close(1000);
        } catch {
          // Already closed.
        }
      },
    };
    if (!room.connect(connection, Date.now())) return refuse('full');

    server.accept();
    const disconnect = () => {
      room.disconnect(connection, Date.now());
      connection.close();
      this.schedule();
    };
    server.addEventListener('message', ({ data }) => {
      if (typeof data === 'string') room.receive(connection, data, Date.now());
      this.schedule();
    });
    server.addEventListener('close', disconnect);
    server.addEventListener('error', disconnect);
    this.schedule();

    return new Response(null, { status: 101, webSocket: client });
  }

  /** Sets one timer for the next thing the room has to do. */
  private schedule() {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
    if (!this.room || this.room.isEmpty) {
      this.room = null;
      return;
    }

    this.timer = setTimeout(
      () => {
        this.room?.update(Date.now());
        this.schedule();
      },
      Math.max(0, this.room.nextUpdateAt - Date.now()),
    );
  }
}
