// The game engine: pure rules, no React, no UI, no sound.
// Every function takes a state and returns a NEW state, which makes the
// rules easy to test and reuse.

import {
  GRID_SIZE,
  INITIAL_SNAKE_LENGTH,
  MIN_TICK_MS,
  SPEEDUP_PER_FOOD_MS,
  START_TICK_MS,
} from './constants';

export type Point = { x: number; y: number };
export type Direction = 'up' | 'down' | 'left' | 'right';
export type GameStatus = 'ready' | 'playing' | 'paused' | 'over';

/** One snake on the board and where it is heading. */
export type MovingSnake = {
  /** Cells the snake occupies, head first. */
  snake: Point[];
  /** Direction of the last move. */
  direction: Direction;
  /** Turns waiting to happen, applied one per move. */
  queuedTurns: Direction[];
};

export type MoveOutcome = 'moved' | 'ate' | 'hitWall' | 'bitSelf';

export type GameState = MovingSnake & {
  food: Point;
  score: number;
  status: GameStatus;
};

/** What happened on a tick, so the app can react (sounds, saving scores). */
export type TickEvent = 'moved' | 'ate' | 'crashed';

type Random = () => number;

export const DIRECTIONS = ['up', 'down', 'left', 'right'] as const satisfies readonly Direction[];

const STEP: Record<Direction, Point> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

export const OPPOSITE: Record<Direction, Direction> = {
  up: 'down',
  down: 'up',
  left: 'right',
  right: 'left',
};

/** Two queued turns lets quick "up then left" swipes both register. */
const MAX_QUEUED_TURNS = 2;

export const stepFrom = (p: Point, direction: Direction): Point => ({
  x: p.x + STEP[direction].x,
  y: p.y + STEP[direction].y,
});

export const samePoint = (a: Point, b: Point) => a.x === b.x && a.y === b.y;

export const isOutside = (p: Point) => p.x < 0 || p.y < 0 || p.x >= GRID_SIZE || p.y >= GRID_SIZE;

/** A fresh game: short snake in the middle-left, facing right. */
export function createGame(random: Random = Math.random): GameState {
  const y = Math.floor(GRID_SIZE / 2);
  const headX = Math.floor(GRID_SIZE / 4) + INITIAL_SNAKE_LENGTH - 1;
  const snake = Array.from({ length: INITIAL_SNAKE_LENGTH }, (_, i) => ({ x: headX - i, y }));

  const food = placeFood(snake, random);
  if (!food) throw new Error('Board is too small for the snake');

  return { snake, direction: 'right', queuedTurns: [], food, score: 0, status: 'ready' };
}

/** Food goes on a random EMPTY cell. Returns null if the board is full. */
export function placeFood(snake: Point[], random: Random = Math.random): Point | null {
  const taken = new Set(snake.map((p) => p.y * GRID_SIZE + p.x));
  const free: Point[] = [];
  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      if (!taken.has(y * GRID_SIZE + x)) free.push({ x, y });
    }
  }
  if (free.length === 0) return null;
  return free[Math.floor(random() * free.length)];
}

/**
 * Remember a swipe. U-turns are ignored (the snake would bite its own neck),
 * and each turn is checked against the one queued before it, so fast
 * double-swipes can't sneak a U-turn in between two moves.
 */
export function queueTurn(state: GameState, turn: Direction): GameState {
  if (state.status !== 'ready' && state.status !== 'playing') return state;

  return addTurn(state, turn);
}

/** The turn rules on their own, shared by every game mode. */
export function addTurn<T extends MovingSnake>(mover: T, turn: Direction): T {
  const { queuedTurns } = mover;
  const previous = queuedTurns[queuedTurns.length - 1] ?? mover.direction;
  if (turn === previous || turn === OPPOSITE[previous]) return mover;
  if (queuedTurns.length >= MAX_QUEUED_TURNS) return mover;

  return { ...mover, queuedTurns: [...queuedTurns, turn] };
}

/**
 * Moves one snake one cell, shared by every game mode. Like a train: add a
 * car at the front, drop one at the back. Eating skips dropping the back car,
 * so the snake grows, until it reaches maxLength.
 */
export function moveSnake(
  mover: MovingSnake,
  food: Point | null,
  maxLength = Infinity,
): MovingSnake & { outcome: MoveOutcome } {
  const [direction = mover.direction, ...queuedTurns] = mover.queuedTurns;
  const { snake } = mover;
  const newHead = stepFrom(snake[0], direction);

  const ate = food !== null && samePoint(newHead, food);
  // The tail moves out of the way, unless the snake is growing.
  const body = ate && snake.length < maxLength ? snake : snake.slice(0, -1);

  const crash = isOutside(newHead)
    ? 'hitWall'
    : body.some((p) => samePoint(p, newHead))
      ? 'bitSelf'
      : null;
  if (crash) return { snake, direction, queuedTurns: [], outcome: crash };

  return { snake: [newHead, ...body], direction, queuedTurns, outcome: ate ? 'ate' : 'moved' };
}

/** One heartbeat of the game. */
export function tick(
  state: GameState,
  random: Random = Math.random,
): { state: GameState; event: TickEvent | null } {
  if (state.status !== 'playing') return { state, event: null };

  const { outcome, ...moved } = moveSnake(state, state.food);

  if (outcome === 'hitWall' || outcome === 'bitSelf') {
    return { state: { ...state, ...moved, status: 'over' }, event: 'crashed' };
  }
  if (outcome === 'moved') {
    return { state: { ...state, ...moved }, event: 'moved' };
  }

  // No room left for food means the snake filled the board: game won.
  const food = placeFood(moved.snake, random);
  return {
    state: {
      ...state,
      ...moved,
      score: state.score + 1,
      food: food ?? state.food,
      status: food ? 'playing' : 'over',
    },
    event: 'ate',
  };
}

/** Speed rises with the score: each food shaves a few ms off each move. */
export function getTickMs(score: number): number {
  return Math.max(MIN_TICK_MS, START_TICK_MS - score * SPEEDUP_PER_FOOD_MS);
}

/** How far along the speed-up the game is: 0 at the start, 1 at top speed. */
export function getSpeedProgress(score: number): number {
  return (START_TICK_MS - getTickMs(score)) / (START_TICK_MS - MIN_TICK_MS);
}

export function startGame(state: GameState): GameState {
  return state.status === 'ready' ? { ...state, status: 'playing' } : state;
}

export function pauseGame(state: GameState): GameState {
  return state.status === 'playing' ? { ...state, status: 'paused' } : state;
}

export function resumeGame(state: GameState): GameState {
  return state.status === 'paused' ? { ...state, status: 'playing', queuedTurns: [] } : state;
}
