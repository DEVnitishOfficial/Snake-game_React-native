import { GRID_SIZE, MATCH_DURATIONS_MS, MAX_MATCH_SNAKE_LENGTH } from '../constants';
import type { Direction, Point } from '../engine';
import {
  advanceMatch,
  createMatch,
  type MatchPlayer,
  type MatchState,
  pauseMatch,
  queueMatchTurn,
  resumeMatch,
  setMatchSpeed,
  startMatch,
} from '../match-engine';

const first = () => 0;

type Setup = {
  user?: Partial<MatchPlayer>;
  computer?: Partial<MatchPlayer>;
  food?: Point;
  remainingMs?: number;
};

/** A running match where both snakes move every 100 ms, unless changed. */
function playing({ user, computer, ...rest }: Setup = {}): MatchState {
  const match = startMatch(
    createMatch({ durationMs: 30_000, tickMs: { user: 100, computer: 100 } }, first),
  );
  return {
    ...match,
    ...rest,
    players: {
      user: { ...match.players.user, ...user },
      computer: { ...match.players.computer, ...computer },
    },
  };
}

/** Its next move, to the right, lands on its own body. */
const aboutToBite = {
  snake: [
    { x: 5, y: 5 },
    { x: 5, y: 6 },
    { x: 6, y: 6 },
    { x: 6, y: 5 },
    { x: 7, y: 5 },
  ],
  direction: 'up' as Direction,
  queuedTurns: ['right' as Direction],
};

describe('setup', () => {
  it('offers matches from 30 seconds to 60 minutes', () => {
    expect(MATCH_DURATIONS_MS.map((ms) => ms / 60_000)).toEqual([0.5, 1, 5, 10, 20, 30, 60]);
  });

  it('gives both snakes a mirrored start', () => {
    const { user, computer } = createMatch({ durationMs: 30_000 }, first).players;
    expect(computer.snake).toEqual(
      user.snake.map(({ x, y }) => ({ x: GRID_SIZE - 1 - x, y: GRID_SIZE - 1 - y })),
    );
    expect([user.direction, computer.direction]).toEqual(['right', 'left']);
  });

  it('rejects a speed that would never let time pass', () => {
    expect(() => createMatch({ durationMs: 1000, tickMs: { user: 0 } })).toThrow('tickMs');
  });
});

describe('moving', () => {
  it('lets each snake move at its own speed', () => {
    const before = playing({ user: { tickMs: 50, nextMoveInMs: 50 } });
    const { players } = advanceMatch(before, 200).state;
    expect(players.user.snake[0].x - before.players.user.snake[0].x).toBe(4);
    expect(before.players.computer.snake[0].x - players.computer.snake[0].x).toBe(2);
  });

  it('gives the same result however the time is sliced', () => {
    let sliced = playing();
    for (let i = 0; i < 100; i++) sliced = advanceMatch(sliced, 5).state;
    expect(sliced).toEqual(advanceMatch(playing(), 500).state);
  });

  it('steers only the chosen snake', () => {
    const { state } = advanceMatch(queueMatchTurn(playing(), 'user', 'down'), 100);
    expect(state.players.user.direction).toBe('down');
    expect(state.players.computer.direction).toBe('left');
  });

  it('lets both snakes go through walls', () => {
    const { state } = advanceMatch(
      playing({
        user: { snake: [{ x: GRID_SIZE - 1, y: 3 }], direction: 'right' },
        computer: { snake: [{ x: 3, y: 0 }], direction: 'up' },
      }),
      100,
    );
    expect(state.status).toBe('playing');
    expect(state.players.user.snake).toEqual([{ x: 0, y: 3 }]);
    expect(state.players.computer.snake).toEqual([{ x: 3, y: GRID_SIZE - 1 }]);
  });

  it('lets the snakes overlap', () => {
    const { state, events } = advanceMatch(
      playing({
        user: { snake: [{ x: 5, y: 5 }, { x: 4, y: 5 }], direction: 'right' },
        computer: { snake: [{ x: 6, y: 5 }, { x: 7, y: 5 }], direction: 'left' },
      }),
      200,
    );
    expect(state.status).toBe('playing');
    expect(events).toEqual([]);
  });
});

describe('eating', () => {
  it('scores and grows only the snake that ate, and moves the food', () => {
    const { state, events } = advanceMatch(playing({ food: { x: 4, y: 5 } }), 100, { random: first });
    expect(events).toEqual([{ player: 'user', type: 'ate' }]);
    expect(state.players.user).toMatchObject({ score: 1 });
    expect(state.players.user.snake).toHaveLength(4);
    expect(state.players.computer).toMatchObject({ score: 0 });
    expect(state.food).toEqual({ x: 0, y: 0 });
  });

  it('counts for both when they reach it at the same instant', () => {
    const { state } = advanceMatch(
      playing({
        user: { snake: [{ x: 9, y: 9 }], direction: 'right' },
        computer: { snake: [{ x: 11, y: 9 }], direction: 'left' },
        food: { x: 10, y: 9 },
      }),
      100,
    );
    expect([state.players.user.score, state.players.computer.score]).toEqual([1, 1]);
  });

  it('never puts new food under either snake', () => {
    const topRow = Array.from({ length: 10 }, (_, x) => ({ x: 9 - x, y: 0 }));
    const { state } = advanceMatch(
      playing({
        user: { snake: [{ x: 3, y: 5 }], direction: 'right' },
        computer: { snake: topRow, direction: 'right' },
        food: { x: 4, y: 5 },
      }),
      100,
      { random: first },
    );
    // The computer now covers x 1-10 of the top row, so x 0 is the first free cell.
    expect(state.food).toEqual({ x: 0, y: 0 });
    const covered = [...state.players.user.snake, ...state.players.computer.snake];
    expect(covered).not.toContainEqual(state.food);
  });

  it('keeps scoring but stops growing at the length limit', () => {
    // A snake folded back and forth over rows 10 and up, about to eat above it.
    const folded = Array.from({ length: MAX_MATCH_SNAKE_LENGTH }, (_, i) => {
      const y = Math.floor(i / 10);
      return { x: y % 2 ? 9 - (i % 10) : i % 10, y: 10 + y };
    });
    const { state } = advanceMatch(
      playing({ user: { snake: folded, direction: 'up', score: 60 }, food: { x: 0, y: 9 } }),
      100,
    );
    expect(state.players.user.score).toBe(61);
    expect(state.players.user.snake).toHaveLength(MAX_MATCH_SNAKE_LENGTH);
  });
});

describe('winning', () => {
  it('goes to the other side when a snake bites itself, whatever the score', () => {
    const { state, events } = advanceMatch(playing({ user: { ...aboutToBite, score: 50 } }), 100);
    expect(state).toMatchObject({
      status: 'over',
      result: { winner: 'computer', reason: 'bitSelf' },
    });
    expect(events).toEqual([{ player: 'user', type: 'crashed' }]);
  });

  it('goes to the user when the computer bites itself', () => {
    const { state } = advanceMatch(playing({ computer: aboutToBite }), 100);
    expect(state.result).toEqual({ winner: 'user', reason: 'bitSelf' });
  });

  it('is a draw when both go out at the same instant', () => {
    const { state } = advanceMatch(playing({ user: aboutToBite, computer: aboutToBite }), 100);
    expect(state.result?.winner).toBe('draw');
  });

  it.each([
    [3, 2, 'user'],
    [2, 3, 'computer'],
    [2, 2, 'draw'],
  ] as const)('on time, %i-%i goes to: %s', (userScore, computerScore, winner) => {
    const { state } = advanceMatch(
      playing({ user: { score: userScore }, computer: { score: computerScore }, remainingMs: 50 }),
      1000,
    );
    expect(state).toMatchObject({
      status: 'over',
      remainingMs: 0,
      result: { winner, reason: 'time' },
    });
  });

  it('counts food eaten on the final whistle', () => {
    const { state } = advanceMatch(playing({ food: { x: 4, y: 5 }, remainingMs: 100 }), 100);
    expect(state.result).toEqual({ winner: 'user', reason: 'time' });
  });
});

describe('pausing', () => {
  it('stops the clock and the snakes until resumed', () => {
    const paused = pauseMatch(playing());
    expect(advanceMatch(paused, 5000)).toEqual({ state: paused, events: [] });
    expect(queueMatchTurn(paused, 'user', 'up')).toBe(paused);
    expect(advanceMatch(resumeMatch(paused), 1000).state.remainingMs).toBe(29_000);
  });

  it('does not start before startMatch', () => {
    const ready = createMatch({ durationMs: 30_000 });
    expect(advanceMatch(ready, 1000).state).toBe(ready);
  });
});

it('plays a full 60-minute match with the board always valid', () => {
  // Both snakes circle the outer edge, eating whatever lands in their way.
  const clockwise = (p: Point): Direction => {
    const last = GRID_SIZE - 1;
    if (p.y === 0) return p.x < last ? 'right' : 'down';
    if (p.x === last) return p.y < last ? 'down' : 'left';
    if (p.y === last) return p.x > 0 ? 'left' : 'up';
    return 'up';
  };
  let seed = 1;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  let match = playing({
    user: { snake: [{ x: 0, y: 0 }], direction: 'right' },
    computer: { snake: [{ x: GRID_SIZE - 1, y: GRID_SIZE - 1 }], direction: 'left' },
    remainingMs: 3_600_000,
  });
  while (match.status === 'playing') {
    for (const id of ['user', 'computer'] as const) {
      match = queueMatchTurn(match, id, clockwise(match.players[id].snake[0]));
    }
    match = advanceMatch(match, 100, { random }).state;
  }

  expect(match.result?.reason).toBe('time');
  expect(match.remainingMs).toBe(0);
});

describe('changing speed', () => {
  const headX = (match: MatchState) => match.players.user.snake[0].x;

  it('moves the snake more often and leaves the computer alone', () => {
    const start = playing({ food: { x: 0, y: 19 } });
    const fast = advanceMatch(setMatchSpeed(start, 'user', 50), 400).state;

    expect(headX(fast) - headX(start)).toBe(8);
    expect(start.players.computer.snake[0].x - fast.players.computer.snake[0].x).toBe(4);
  });

  it('keeps a half-finished wait half finished', () => {
    const half = advanceMatch(playing(), 50).state;
    expect(setMatchSpeed(half, 'user', 300).players.user.nextMoveInMs).toBe(150);
    expect(setMatchSpeed(half, 'user', 60).players.user.nextMoveInMs).toBe(30);
  });

  it('cannot stall or rush the snake by switching back and forth', () => {
    const start = playing({ food: { x: 0, y: 19 } });
    let match = start;
    for (let i = 0; i < 40; i++) {
      match = setMatchSpeed(match, 'user', i % 2 ? 100 : 200);
      match = advanceMatch(match, 10).state;
    }
    // 200 ms at each speed: one move at 200 and two at 100.
    expect(headX(match) - headX(start)).toBeGreaterThanOrEqual(2);
    expect(headX(match) - headX(start)).toBeLessThanOrEqual(3);
  });

  it('works before the start and while paused', () => {
    const ready = createMatch({ durationMs: 30_000 }, first);
    expect(setMatchSpeed(ready, 'user', 70)).toMatchObject({
      status: 'ready',
      players: { user: { tickMs: 70 } },
    });
    expect(setMatchSpeed(pauseMatch(playing()), 'user', 70).status).toBe('paused');
  });

  it('rejects a speed of zero', () => {
    expect(() => setMatchSpeed(playing(), 'user', 0)).toThrow('above zero');
  });
});
