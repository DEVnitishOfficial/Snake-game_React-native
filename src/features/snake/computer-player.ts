// The computer's brain. Pure like the engines: it looks at its snake and the
// food, and answers one question: which way next?

import {
  DIFFICULTIES,
  type Difficulty,
  GRID_SIZE,
  MAX_MATCH_SNAKE_LENGTH,
} from './constants';
import {
  type Direction,
  DIRECTIONS,
  isOutside,
  type MovingSnake,
  moveSnake,
  OPPOSITE,
  type Point,
  samePoint,
  stepFrom,
} from './engine';
import type { Steer } from './match-engine';

type Random = () => number;

/** One possible move and the snake it leads to. */
type Option = { direction: Direction; after: MovingSnake };

export function createComputerPlayer(
  difficulty: Difficulty,
  random: Random = Math.random,
): Steer {
  const { wanderChance, carelessChance } = DIFFICULTIES[difficulty];

  return (mover, food) => {
    let options = survivableMoves(mover, food);
    if (random() >= carelessChance) {
      // While a snake can reach its own tail, it always has a way out.
      const safe = options.filter(({ after }) => canReachTail(after.snake));
      if (safe.length > 0) options = safe;
    }
    if (options.length === 0) return mover.direction; // Trapped: nothing helps.

    if (random() < wanderChance) {
      return options[Math.floor(random() * options.length)].direction;
    }

    const towardsFood = explore(mover.snake, food).firstStep;
    if (options.some(({ direction }) => direction === towardsFood)) return towardsFood!;

    return roomiest(options).direction;
  };
}

/** Every move that doesn't crash straight away. */
function survivableMoves(mover: MovingSnake, food: Point): Option[] {
  return DIRECTIONS.filter((direction) => direction !== OPPOSITE[mover.direction]).flatMap(
    (direction) => {
      const turned = { ...mover, queuedTurns: [direction] };
      const { outcome, ...after } = moveSnake(turned, food, MAX_MATCH_SNAKE_LENGTH);
      return outcome === 'moved' || outcome === 'ate' ? [{ direction, after }] : [];
    },
  );
}

function canReachTail(snake: Point[]): boolean {
  return explore(snake, snake[snake.length - 1]).firstStep !== null;
}

/** The move that leaves the most cells within reach. */
function roomiest(options: Option[]): Option {
  const room = options.map(({ after }) => explore(after.snake).reachable);
  return options[room.indexOf(Math.max(...room))];
}

/**
 * Spreads out from the head one step at a time, like water, until it touches
 * the target. The first touch is always by a shortest route. (This is a
 * breadth-first search.) It knows the body moves on: a cell near the tail is
 * free again by the time the head gets there.
 */
function explore(
  snake: Point[],
  target?: Point,
): { firstStep: Direction | null; reachable: number } {
  const key = (p: Point) => p.y * GRID_SIZE + p.x;
  /** For each body cell, how many moves until the snake has left it. */
  const freeAfter = new Map(snake.map((p, i) => [key(p), snake.length - i]));
  const visited = new Set([key(snake[0])]);

  let edge: { point: Point; firstStep: Direction | null }[] = [
    { point: snake[0], firstStep: null },
  ];
  for (let moves = 1; edge.length > 0; moves++) {
    const nextEdge: typeof edge = [];
    for (const { point, firstStep } of edge) {
      for (const direction of DIRECTIONS) {
        const next = stepFrom(point, direction);
        if (isOutside(next) || visited.has(key(next))) continue;
        if ((freeAfter.get(key(next)) ?? 0) > moves) continue;

        const step = firstStep ?? direction;
        if (target && samePoint(next, target)) return { firstStep: step, reachable: visited.size };
        visited.add(key(next));
        nextEdge.push({ point: next, firstStep: step });
      }
    }
    edge = nextEdge;
  }
  return { firstStep: null, reachable: visited.size };
}
