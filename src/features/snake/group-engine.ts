// The rules of a group game: 2 to 8 friends on one board, last snake alive wins.
// Pure like engine.ts, so the room server can run the very same file.
//
// The host picks one speed for everyone, so unlike a match there is a shared
// tick: every snake moves once per tick. The state is plain JSON, ready to send.

import {
  GRID_SIZE,
  INITIAL_SNAKE_LENGTH,
  MAX_AWAY_MS,
  MAX_GROUP_CELLS,
  MAX_GROUP_PLAYERS,
  MAX_MATCH_SNAKE_LENGTH,
  MIN_GROUP_PLAYERS,
  SNAKES_PER_FOOD,
} from './constants';
import {
  addTurn,
  type Direction,
  moveSnake,
  type MovingSnake,
  placeFood,
  type Point,
  samePoint,
  stepFrom,
} from './engine';

/** 'left' = quit the game, or was disconnected for too long. */
export type OutReason = 'hitWall' | 'bitSelf' | 'left';

export type GroupPlayer = MovingSnake & {
  id: string;
  score: number;
  /** Set once the player is out. The tick decides who lasted longer. */
  out: { reason: OutReason; tick: number } | null;
  /** Disconnected: the snake waits in place until they return or run out of time. */
  away: boolean;
  /** How much disconnected time they have left in this game. */
  awayLeftMs: number;
};

export type GroupState = {
  /** In the order they joined. */
  players: GroupPlayer[];
  foods: Point[];
  tickMs: number;
  /** Ticks played so far. */
  tick: number;
  remainingMs: number;
  /** No pause: one player must not be able to stop everyone else's game. */
  status: 'ready' | 'playing' | 'over';
};

/** Something the app may react to, such as a sound or "Ravi hit the wall". */
export type GroupEvent =
  | { type: 'ate'; playerId: string }
  | { type: 'out'; playerId: string; reason: OutReason };

export type GroupOptions = { playerIds: string[]; durationMs: number; tickMs: number };

type Step = { state: GroupState; events: GroupEvent[] };
type Random = () => number;

/**
 * Start rows for the snakes on the left. Each is mirrored for one on the right,
 * so all eight have a row to themselves and the same distance to the wall ahead.
 */
const LEFT_START_ROWS = [5, 13, 1, 9];

export function createGroupGame(
  { playerIds, durationMs, tickMs }: GroupOptions,
  random: Random = Math.random,
): GroupState {
  if (playerIds.length < MIN_GROUP_PLAYERS || playerIds.length > MAX_GROUP_PLAYERS) {
    throw new Error(`A group game needs ${MIN_GROUP_PLAYERS} to ${MAX_GROUP_PLAYERS} players`);
  }
  if (new Set(playerIds).size < playerIds.length) throw new Error('Player ids must be unique');
  if (!(tickMs > 0)) throw new Error('tickMs must be above zero');

  const players = playerIds.map(createPlayer);
  return {
    players,
    foods: fillFoods([], players, random),
    tickMs,
    tick: 0,
    remainingMs: durationMs,
    status: 'ready',
  };
}

/** Counts everyone who started, so nobody's limit changes during a game. */
export function maxGroupSnakeLength(playerCount: number): number {
  return Math.min(MAX_MATCH_SNAKE_LENGTH, Math.floor(MAX_GROUP_CELLS / playerCount));
}

function createPlayer(id: string, index: number): GroupPlayer {
  const last = GRID_SIZE - 1;
  const onLeft = index % 2 === 0;
  const row = LEFT_START_ROWS[Math.floor(index / 2)];
  const snake = Array.from({ length: INITIAL_SNAKE_LENGTH }, (_, i) => {
    const x = INITIAL_SNAKE_LENGTH - i;
    return onLeft ? { x, y: row } : { x: last - x, y: last - row };
  });
  return {
    id,
    snake,
    direction: onLeft ? 'right' : 'left',
    queuedTurns: [],
    score: 0,
    out: null,
    away: false,
    awayLeftMs: MAX_AWAY_MS,
  };
}

export function startGroupGame(state: GroupState): GroupState {
  return state.status === 'ready' ? { ...state, status: 'playing' } : state;
}

/** Steer one snake. The same U-turn rules as the classic game apply. */
export function queueGroupTurn(state: GroupState, id: string, turn: Direction): GroupState {
  if (state.status === 'over') return state;
  return updatePlayer(state, id, (player) => addTurn(player, turn));
}

/** Mark a player as disconnected, or as back again. */
export function setAway(state: GroupState, id: string, away: boolean): GroupState {
  if (state.status === 'over') return state;
  return updatePlayer(state, id, (player) =>
    player.away === away ? player : { ...player, away, queuedTurns: [] },
  );
}

/** A player quits on purpose. They are out at once. */
export function leaveGroupGame(state: GroupState, id: string): Step {
  if (state.status === 'over') return { state, events: [] };

  const next = updatePlayer(state, id, (player) => putOut(player, 'left', state.tick));
  if (next === state) return { state, events: [] };
  return {
    state: finishIfDecided(next),
    events: [{ type: 'out', playerId: id, reason: 'left' }],
  };
}

/** One heartbeat: every snake still in the game moves one cell, all at once. */
export function tickGroup(state: GroupState, random: Random = Math.random): Step {
  if (state.status !== 'playing') return { state, events: [] };

  const tick = state.tick + 1;
  const events: GroupEvent[] = [];
  const eaten = new Set<Point>();
  const maxLength = maxGroupSnakeLength(state.players.length);

  const players = state.players.map((player): GroupPlayer => {
    if (player.out) return player;

    if (player.away) {
      const awayLeftMs = Math.max(0, player.awayLeftMs - state.tickMs);
      if (awayLeftMs > 0) return { ...player, awayLeftMs };
      events.push({ type: 'out', playerId: player.id, reason: 'left' });
      return putOut({ ...player, awayLeftMs }, 'left', tick);
    }

    const newHead = stepFrom(player.snake[0], player.queuedTurns[0] ?? player.direction);
    const food = state.foods.find((p) => samePoint(p, newHead)) ?? null;
    const { outcome, ...moved } = moveSnake(player, food, maxLength);

    if (outcome === 'hitWall' || outcome === 'bitSelf') {
      events.push({ type: 'out', playerId: player.id, reason: outcome });
      return putOut({ ...player, ...moved }, outcome, tick);
    }
    if (food) {
      // Two snakes arriving together both score, like in a match.
      eaten.add(food);
      events.push({ type: 'ate', playerId: player.id });
    }
    return { ...player, ...moved, score: player.score + (food ? 1 : 0) };
  });

  const foodsLeft = state.foods.filter((food) => !eaten.has(food));
  const next: GroupState = {
    ...state,
    players,
    foods: fillFoods(foodsLeft, players, random),
    tick,
    remainingMs: Math.max(0, state.remainingMs - state.tickMs),
  };
  return { state: finishIfDecided(next), events };
}

/**
 * Everyone from first to last. Those still in come first, then whoever lasted
 * longer; the score decides the rest. An exact tie shares a rank (1, 1, 3).
 */
export function rankGroup(state: GroupState): { id: string; rank: number }[] {
  const compare = (a: GroupPlayer, b: GroupPlayer) => {
    const lasted = (player: GroupPlayer) => player.out?.tick ?? state.tick + 1;
    return lasted(b) - lasted(a) || b.score - a.score;
  };
  const sorted = [...state.players].sort(compare);
  return sorted.map((player) => ({
    id: player.id,
    rank: sorted.findIndex((other) => compare(other, player) === 0) + 1,
  }));
}

/** Empty until the game is over. More than one only after an exact tie. */
export function groupWinners(state: GroupState): string[] {
  if (state.status !== 'over') return [];
  return rankGroup(state)
    .filter(({ rank }) => rank === 1)
    .map(({ id }) => id);
}

const stillIn = (players: GroupPlayer[]) => players.filter((player) => !player.out);

function finishIfDecided(state: GroupState): GroupState {
  const decided = stillIn(state.players).length <= 1 || state.remainingMs <= 0;
  return decided ? { ...state, status: 'over' } : state;
}

function putOut(player: GroupPlayer, reason: OutReason, tick: number): GroupPlayer {
  return { ...player, queuedTurns: [], away: false, out: { reason, tick } };
}

/** Changes one player who is still in. Returns the same state if nothing changed. */
function updatePlayer(
  state: GroupState,
  id: string,
  change: (player: GroupPlayer) => GroupPlayer,
): GroupState {
  const player = state.players.find((p) => p.id === id);
  if (!player || player.out) return state;

  const changed = change(player);
  if (changed === player) return state;
  return { ...state, players: state.players.map((p) => (p === player ? changed : p)) };
}

/** Tops the food up to the right amount. Snakes that are out leave the board. */
function fillFoods(foods: Point[], players: GroupPlayer[], random: Random): Point[] {
  const snakes = stillIn(players);
  const wanted = Math.ceil(snakes.length / SNAKES_PER_FOOD);
  const filled = [...foods];
  while (filled.length < wanted) {
    const food = placeFood([...snakes.flatMap(({ snake }) => snake), ...filled], random);
    if (!food) break;
    filled.push(food);
  }
  return filled;
}
