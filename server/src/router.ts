// Finds the right room for a request.
//
//   GET /rooms        opens a new room and connects its first player
//   GET /rooms/K7PQ2  connects to that room
//
// Both are WebSockets.

import {
  createRoomCode,
  parseRoomCode,
  type ServerMessage,
} from '../../src/features/snake/group-protocol';

export interface Env {
  ROOMS: DurableObjectNamespace;
}

const CODE_TRIES = 5;

export async function route(request: Request, env: Env): Promise<Response> {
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
}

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
export function refuse(reason: (ServerMessage & { type: 'error' })['reason']): Response {
  const { 0: client, 1: server } = new WebSocketPair();
  server.accept();
  server.send(JSON.stringify({ type: 'error', reason } satisfies ServerMessage));
  server.close(1000, reason);
  return new Response(null, { status: 101, webSocket: client });
}
