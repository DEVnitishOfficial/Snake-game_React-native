// The Cloudflare side. Each room is a Durable Object: a tiny server of its own,
// found by its code. It passes messages and time to the rules in room.ts.

import { DurableObject } from 'cloudflare:workers';

import { type Connection, Room } from './room';
import { type Env, refuse, route } from './router';

// Used on this computer. Online, players come in through entrance/.
export default { fetch: route } satisfies ExportedHandler<Env>;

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
