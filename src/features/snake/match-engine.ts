// The rules of a match: the user's snake against the computer's, on one board,
// against the clock. Pure like engine.ts: no React, no UI, no timers.
//
// Snakes move at their own speeds, so there is no shared tick. The app reports
// how much time has passed and advanceMatch works out every move in it.

import { GRID_SIZE, INITIAL_SNAKE_LENGTH, MAX_MATCH_SNAKE_LENGTH, START_TICK_MS } from './constants';
import {
  addTurn,
  type Direction,
  type GameStatus,
  type MoveOutcome,
  type MovingSnake,
  moveSnake,
  placeFood,
  type Point,
} from './engine';

export type PlayerId = 'user' | 'computer';

export const PLAYER_IDS = ['user', 'computer'] as const satisfies readonly PlayerId[];

export type MatchPlayer = MovingSnake & {
  score: number;
  /** Milliseconds between this snake's moves. Lower = faster. */
  tickMs: number;
  /** Milliseconds until its next move. */
  nextMoveInMs: number;
};

export type MatchResult = {
  winner: PlayerId | 'draw';
  /** Time ran out, or a snake went out by hitting a wall or biting itself. */
  reason: 'time' | 'hitWall' | 'bitSelf';
};

export type MatchState = {
  players: Record<PlayerId, MatchPlayer>;
  /** Both snakes race for the same food. */
  food: Point;
  remainingMs: number;
  status: GameStatus;
  /** Set only when the match is over. */
  result: MatchResult | null;
};

/** Something the app may react to, such as playing a sound. */
export type MatchEvent = { player: PlayerId; type: 'ate' | 'crashed' };

export type MatchOptions = {
  durationMs: number;
  tickMs?: Partial<Record<PlayerId, number>>;
};

type Random = () => number;

/** Decides where a snake goes next. Asked once, right before each of its moves. */
export type Steer = (mover: MovingSnake, food: Point) => Direction;

type AdvanceOptions = {
  /** Who drives the computer's snake. Without it, the snake goes straight on. */
  steerComputer?: Steer;
  random?: Random;
};

/** A fresh match: the snakes start in opposite corners, heading inwards. */
export function createMatch(
  { durationMs, tickMs = {} }: MatchOptions,
  random: Random = Math.random,
): MatchState {
  const row = Math.floor(GRID_SIZE / 4);
  const last = GRID_SIZE - 1;
  const userSnake = Array.from({ length: INITIAL_SNAKE_LENGTH }, (_, i) => ({
    x: INITIAL_SNAKE_LENGTH - i,
    y: row,
  }));
  // The same start turned upside down, so neither side has an advantage.
  const computerSnake = userSnake.map(({ x, y }) => ({ x: last - x, y: last - y }));

  const players = {
    user: createPlayer(userSnake, 'right', tickMs.user),
    computer: createPlayer(computerSnake, 'left', tickMs.computer),
  };
  const food = placeFood([...userSnake, ...computerSnake], random);
  if (!food) throw new Error('Board is too small for two snakes');

  return { players, food, remainingMs: durationMs, status: 'ready', result: null };
}

function createPlayer(snake: Point[], direction: Direction, tickMs = START_TICK_MS): MatchPlayer {
  checkTick(tickMs);
  return { snake, direction, queuedTurns: [], score: 0, tickMs, nextMoveInMs: tickMs };
}

/** A speed of zero would mean endless moves in no time. */
function checkTick(tickMs: number) {
  if (!(tickMs > 0)) throw new Error('tickMs must be above zero');
}

/**
 * Change one snake's speed, even mid-match. A half-finished wait stays half
 * finished, so tapping the buttons quickly can neither skip nor stall a move.
 */
export function setMatchSpeed(state: MatchState, id: PlayerId, tickMs: number): MatchState {
  checkTick(tickMs);
  const player = state.players[id];
  if (player.tickMs === tickMs) return state;

  const nextMoveInMs = player.nextMoveInMs * (tickMs / player.tickMs);
  return {
    ...state,
    players: { ...state.players, [id]: { ...player, tickMs, nextMoveInMs } },
  };
}

/** Steer one snake. The same U-turn rules as the classic game apply. */
export function queueMatchTurn(state: MatchState, id: PlayerId, turn: Direction): MatchState {
  if (state.status !== 'ready' && state.status !== 'playing') return state;

  const player = addTurn(state.players[id], turn);
  if (player === state.players[id]) return state;
  return { ...state, players: { ...state.players, [id]: player } };
}

/**
 * Moves the match forward by some elapsed time. Works like a calendar: jump to
 * whatever happens next (a move or the final whistle), handle it, repeat.
 */
export function advanceMatch(
  state: MatchState,
  elapsedMs: number,
  options: AdvanceOptions = {},
): { state: MatchState; events: MatchEvent[] } {
  const events: MatchEvent[] = [];
  let left = elapsedMs;

  while (state.status === 'playing' && left > 0) {
    const { user, computer } = state.players;
    const step = Math.min(left, state.remainingMs, user.nextMoveInMs, computer.nextMoveInMs);
    left -= step;

    state = moveDueSnakes(passTime(state, step), events, options);
    if (state.status === 'playing' && state.remainingMs <= 0) state = finishOnTime(state);
  }

  return { state, events };
}

function passTime(state: MatchState, ms: number): MatchState {
  const wait = (player: MatchPlayer) => ({ ...player, nextMoveInMs: player.nextMoveInMs - ms });
  const { user, computer } = state.players;
  return {
    ...state,
    remainingMs: state.remainingMs - ms,
    players: { user: wait(user), computer: wait(computer) },
  };
}

/**
 * Snakes due at the same instant move together, so neither gets an edge: both
 * can eat the same food, and if both go out it is a draw.
 */
function moveDueSnakes(
  state: MatchState,
  events: MatchEvent[],
  { steerComputer, random }: AdvanceOptions,
): MatchState {
  const players = { ...state.players };
  const out: { id: PlayerId; reason: 'hitWall' | 'bitSelf' }[] = [];
  let foodEaten = false;

  for (const id of PLAYER_IDS) {
    let player = players[id];
    if (player.nextMoveInMs > 0) continue;
    if (id === 'computer' && steerComputer) {
      player = addTurn({ ...player, queuedTurns: [] }, steerComputer(player, state.food));
    }

    const { outcome, ...moved } = moveSnake(player, state.food, MAX_MATCH_SNAKE_LENGTH);
    const ate = outcome === 'ate';
    players[id] = {
      ...player,
      ...moved,
      score: player.score + (ate ? 1 : 0),
      nextMoveInMs: player.tickMs,
    };

    if (ate) {
      foodEaten = true;
      events.push({ player: id, type: 'ate' });
    } else if (isCrash(outcome)) {
      out.push({ id, reason: outcome });
      events.push({ player: id, type: 'crashed' });
    }
  }

  let { food } = state;
  if (foodEaten) {
    food = placeFood([...players.user.snake, ...players.computer.snake], random) ?? food;
  }

  const next: MatchState = { ...state, players, food };
  if (out.length === 0) return next;

  const [loser] = out;
  const winner = out.length > 1 ? 'draw' : loser.id === 'user' ? 'computer' : 'user';
  return { ...next, status: 'over', result: { winner, reason: loser.reason } };
}

function isCrash(outcome: MoveOutcome): outcome is 'hitWall' | 'bitSelf' {
  return outcome === 'hitWall' || outcome === 'bitSelf';
}

function finishOnTime(state: MatchState): MatchState {
  const lead = state.players.user.score - state.players.computer.score;
  const winner = lead === 0 ? 'draw' : lead > 0 ? 'user' : 'computer';
  return { ...state, status: 'over', result: { winner, reason: 'time' } };
}

export function startMatch(state: MatchState): MatchState {
  return state.status === 'ready' ? { ...state, status: 'playing' } : state;
}

export function pauseMatch(state: MatchState): MatchState {
  return state.status === 'playing' ? { ...state, status: 'paused' } : state;
}

export function resumeMatch(state: MatchState): MatchState {
  return state.status === 'paused' ? { ...state, status: 'playing' } : state;
}
