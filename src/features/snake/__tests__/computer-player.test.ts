import { createComputerPlayer } from '../computer-player';
import { DIFFICULTIES, type Difficulty } from '../constants';
import type { MovingSnake, Point } from '../engine';
import { advanceMatch, createMatch, type MatchState, startMatch } from '../match-engine';

/** Never wanders and never forgets to look ahead. */
const focused = () => 0.99;

/** Repeatable "randomness", so a failing match can be replayed. */
function seeded(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

const LEVELS = Object.keys(DIFFICULTIES) as Difficulty[];

const mover = (snake: Point[], direction: MovingSnake['direction']): MovingSnake => ({
  snake,
  direction,
  queuedTurns: [],
});

describe.each(LEVELS)('%s computer', (level) => {
  const steer = createComputerPlayer(level, focused);

  it('heads for the food', () => {
    const snake = mover([{ x: 5, y: 5 }, { x: 4, y: 5 }], 'right');
    expect(steer(snake, { x: 9, y: 5 })).toBe('right');
    expect(steer(snake, { x: 5, y: 1 })).toBe('up');
    expect(steer(snake, { x: 5, y: 9 })).toBe('down');
  });

  it('takes the short way through a wall', () => {
    const snake = mover([{ x: 18, y: 5 }, { x: 18, y: 6 }], 'up');
    expect(steer(snake, { x: 1, y: 5 })).toBe('right');
  });

  it('keeps going when every move is a crash', () => {
    const boxedIn = mover(
      [
        { x: 5, y: 5 },
        { x: 5, y: 6 },
        { x: 4, y: 6 },
        { x: 4, y: 5 },
        { x: 4, y: 4 },
        { x: 5, y: 4 },
        { x: 6, y: 4 },
        { x: 6, y: 5 },
        { x: 7, y: 5 },
      ],
      'up',
    );
    expect(steer(boxedIn, { x: 12, y: 12 })).toBe('up');
  });

  it('does not take food that would trap it', () => {
    // The food sits in a pocket at (5, 5), closed in by the snake's own body.
    const body = [
      { x: 6, y: 5 },
      { x: 6, y: 6 },
      { x: 5, y: 6 },
      { x: 4, y: 6 },
      { x: 4, y: 5 },
      { x: 4, y: 4 },
      { x: 5, y: 4 },
      { x: 5, y: 3 },
      { x: 5, y: 2 },
    ];
    expect(steer(mover(body, 'up'), { x: 5, y: 5 })).not.toBe('left');
  });
});

/** The computer plays alone: the user's snake never gets to move. */
function playAlone(level: Difficulty, durationMs: number, seed: number, sliceMs = 1000) {
  const random = seeded(seed);
  const steerComputer = createComputerPlayer(level, random);
  const tickMs = { user: Number.MAX_SAFE_INTEGER, computer: DIFFICULTIES[level].tickMs };
  let match: MatchState = startMatch(createMatch({ durationMs, tickMs }, random));
  while (match.status === 'playing') {
    match = advanceMatch(match, sliceMs, { steerComputer, random }).state;
  }
  return match;
}

describe('in a match', () => {
  it('plays the same whatever the frame rate', () => {
    expect(playAlone('medium', 30_000, 7, 16)).toEqual(playAlone('medium', 30_000, 7, 1000));
  });

  it('scores more on every harder level', () => {
    const total = (level: Difficulty) =>
      [1, 2, 3, 4, 5]
        .map((seed) => playAlone(level, 60_000, seed * 7919).players.computer.score)
        .reduce((sum, score) => sum + score);
    const [easy, medium, hard] = LEVELS.map(total);
    expect(medium).toBeGreaterThan(easy);
    expect(hard).toBeGreaterThan(medium);
  });

  it('survives long hard matches', () => {
    for (const seed of [11, 22, 33]) {
      expect(playAlone('hard', 5 * 60_000, seed * 7919).result?.reason).toBe('time');
    }
  });
});
