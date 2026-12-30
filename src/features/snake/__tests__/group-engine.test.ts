import {
  GRID_SIZE,
  GROUP_SPEEDS_MS,
  MAX_AWAY_MS,
  MAX_GROUP_PLAYERS,
} from '../constants';
import { type Direction, DIRECTIONS, isOutside, stepFrom } from '../engine';
import {
  createGroupGame,
  type GroupPlayer,
  type GroupState,
  groupWinners,
  leaveGroupGame,
  maxGroupSnakeLength,
  queueGroupTurn,
  rankGroup,
  setAway,
  startGroupGame,
  tickGroup,
} from '../group-engine';

const first = () => 0;
const ids = (count: number) => Array.from({ length: count }, (_, i) => `p${i + 1}`);

type Setup = Partial<Omit<GroupState, 'players'>> & {
  players?: Record<string, Partial<GroupPlayer>>;
};

/** A running game that ticks every 100 ms, with the food out of everyone's way. */
function playing(count: number, { players = {}, ...rest }: Setup = {}): GroupState {
  const game = startGroupGame(
    createGroupGame({ playerIds: ids(count), durationMs: 60_000, tickMs: 100 }, first),
  );
  return {
    ...game,
    ...rest,
    players: game.players.map((player) => ({ ...player, ...players[player.id] })),
  };
}

function run(state: GroupState, ticks: number): GroupState {
  for (let i = 0; i < ticks; i++) state = tickGroup(state, first).state;
  return state;
}

const player = (state: GroupState, id: string) => state.players.find((p) => p.id === id)!;

const atWall = { snake: [{ x: GRID_SIZE - 1, y: 3 }], direction: 'right' as Direction };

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
  it('takes 2 to 8 different players', () => {
    const create = (playerIds: string[]) =>
      createGroupGame({ playerIds, durationMs: 60_000, tickMs: 100 });
    expect(() => create(ids(1))).toThrow('2 to 8');
    expect(() => create(ids(9))).toThrow('2 to 8');
    expect(() => create(['a', 'a'])).toThrow('unique');
    expect(create(ids(2)).players).toHaveLength(2);
    expect(create(ids(8)).players).toHaveLength(8);
  });

  it('offers only the slower speeds, and rejects zero', () => {
    expect(GROUP_SPEEDS_MS).toEqual([300, 250, 210, 180, 150, 125]);
    expect(() => createGroupGame({ playerIds: ids(2), durationMs: 1, tickMs: 0 })).toThrow('tickMs');
  });

  it('gives all eight a row of their own and the same distance to the wall', () => {
    const { players } = playing(MAX_GROUP_PLAYERS);
    expect(new Set(players.map(({ snake }) => snake[0].y)).size).toBe(MAX_GROUP_PLAYERS);

    const stepsToWall = players.map(({ snake, direction }) => {
      let steps = 0;
      for (let p = snake[0]; !isOutside(p); p = stepFrom(p, direction)) steps++;
      return steps;
    });
    expect(new Set(stepsToWall).size).toBe(1);
  });

  it('puts out one food for every two snakes', () => {
    expect([2, 3, 5, 8].map((count) => playing(count).foods.length)).toEqual([1, 2, 3, 4]);
  });

  it('does nothing before the start', () => {
    const ready = createGroupGame({ playerIds: ids(2), durationMs: 60_000, tickMs: 100 });
    expect(tickGroup(ready)).toEqual({ state: ready, events: [] });
  });

  it('survives being sent as JSON', () => {
    const game = run(playing(8), 3);
    expect(JSON.parse(JSON.stringify(game))).toEqual(game);
  });
});

describe('playing', () => {
  it('moves every snake once per tick and steers only the chosen one', () => {
    const before = playing(3);
    const after = run(queueGroupTurn(before, 'p1', 'down'), 1);
    expect(player(after, 'p1').snake[0]).toEqual({ x: 3, y: 6 });
    expect(player(after, 'p2').snake[0]).toEqual({ x: 15, y: 14 });
    expect(player(after, 'p3').snake[0]).toEqual({ x: 4, y: 13 });
    expect(after.remainingMs).toBe(before.remainingMs - 100);
  });

  it('lets snakes overlap', () => {
    const { state, events } = tickGroup(
      playing(2, {
        players: {
          p1: { snake: [{ x: 5, y: 5 }, { x: 4, y: 5 }], direction: 'right' },
          p2: { snake: [{ x: 6, y: 5 }, { x: 7, y: 5 }], direction: 'left' },
        },
      }),
    );
    expect(state.status).toBe('playing');
    expect(events).toEqual([]);
  });

  it('scores and grows the snake that ate, and replaces only that food', () => {
    const other = { x: 10, y: 10 };
    const { state, events } = tickGroup(playing(3, { foods: [{ x: 4, y: 5 }, other] }), first);
    expect(events).toEqual([{ type: 'ate', playerId: 'p1' }]);
    expect(player(state, 'p1').snake).toHaveLength(4);
    expect(state.players.map(({ score }) => score)).toEqual([1, 0, 0]);
    expect(state.foods).toEqual([other, { x: 0, y: 0 }]);
  });

  it('counts food for both snakes that reach it together', () => {
    const state = run(
      playing(2, {
        foods: [{ x: 10, y: 9 }],
        players: {
          p1: { snake: [{ x: 9, y: 9 }], direction: 'right' },
          p2: { snake: [{ x: 11, y: 9 }], direction: 'left' },
        },
      }),
      1,
    );
    expect(state.players.map(({ score }) => score)).toEqual([1, 1]);
    expect(state.foods).toHaveLength(1);
  });
});

describe('growing', () => {
  it('stops sooner the more snakes share the board', () => {
    expect([2, 4, 5, 8].map(maxGroupSnakeLength)).toEqual([40, 40, 32, 20]);
  });

  it('keeps scoring at the limit', () => {
    // Folded back and forth over rows 10 and 11, about to eat above it.
    const snake = Array.from({ length: 20 }, (_, i) => ({
      x: i < 10 ? i : 19 - i,
      y: i < 10 ? 10 : 11,
    }));
    const state = run(
      playing(8, {
        foods: [{ x: 0, y: 9 }],
        players: { p1: { snake, direction: 'up', score: 30 } },
      }),
      1,
    );
    expect(player(state, 'p1').score).toBe(31);
    expect(player(state, 'p1').snake).toHaveLength(20);
  });
});

describe('going out', () => {
  it('says who went out and how, while the others play on', () => {
    const { state, events } = tickGroup(playing(8, { players: { p6: atWall, p2: aboutToBite } }));
    expect(events).toEqual([
      { type: 'out', playerId: 'p2', reason: 'bitSelf' },
      { type: 'out', playerId: 'p6', reason: 'hitWall' },
    ]);
    expect(state.status).toBe('playing');
    expect(groupWinners(state)).toEqual([]);
  });

  it('reports it once, and the snake no longer moves or turns', () => {
    const out = run(playing(3, { players: { p1: atWall } }), 1);
    const { state, events } = tickGroup(out);
    expect(events).toEqual([]);
    expect(player(state, 'p1')).toBe(player(out, 'p1'));
    expect(queueGroupTurn(out, 'p1', 'up')).toBe(out);
  });

  it('lets a player quit at once, but only once', () => {
    const { state, events } = leaveGroupGame(playing(3), 'p2');
    expect(events).toEqual([{ type: 'out', playerId: 'p2', reason: 'left' }]);
    expect(state.status).toBe('playing');
    expect(leaveGroupGame(state, 'p2')).toEqual({ state, events: [] });
  });

  it('ignores players who are not in the game', () => {
    const game = playing(2);
    expect(queueGroupTurn(game, 'stranger', 'up')).toBe(game);
    expect(setAway(game, 'stranger', true)).toBe(game);
    expect(leaveGroupGame(game, 'stranger').state).toBe(game);
  });
});

describe('losing connection', () => {
  const awayTicks = MAX_AWAY_MS / 100;
  /** The others are away from the walls for good: a snake circling on the spot. */
  const circle = (state: GroupState, ticks: number, circling: string[]) => {
    const turns: Direction[] = ['down', 'left', 'up', 'right'];
    for (let i = 0; i < ticks; i++) {
      for (const id of circling) state = queueGroupTurn(state, id, turns[i % 4]);
      state = tickGroup(state, first).state;
    }
    return state;
  };

  it('holds the snake still, and it carries on after returning', () => {
    const away = setAway(playing(2), 'p2', true);
    const waited = circle(away, awayTicks - 1, ['p1']);
    expect(player(waited, 'p2').snake).toEqual(player(away, 'p2').snake);

    const back = run(setAway(waited, 'p2', false), 1);
    expect(back.status).toBe('playing');
    expect(player(back, 'p2').snake[0].x).toBe(player(away, 'p2').snake[0].x - 1);
  });

  it('puts them out when the time is up', () => {
    const state = circle(setAway(playing(2), 'p2', true), awayTicks, ['p1']);
    expect(player(state, 'p2').out).toEqual({ reason: 'left', tick: awayTicks });
    expect(groupWinners(state)).toEqual(['p1']);
  });

  it('adds up, so dropping out again and again gives no extra time', () => {
    let state = circle(setAway(playing(2), 'p2', true), awayTicks - 1, ['p1']);
    state = setAway(setAway(state, 'p2', false), 'p2', true);
    expect(player(run(state, 1), 'p2').out?.reason).toBe('left');
  });
});

describe('winning', () => {
  it('goes to the last snake alive, whatever the scores', () => {
    const state = run(playing(2, { players: { p1: { ...atWall, score: 50 } } }), 1);
    expect(state.status).toBe('over');
    expect(groupWinners(state)).toEqual(['p2']);
  });

  it('also ends when the second-last player quits', () => {
    const { state } = leaveGroupGame(playing(2), 'p1');
    expect(state.status).toBe('over');
    expect(groupWinners(state)).toEqual(['p2']);
  });

  it('goes to the higher score when the last two go out together', () => {
    const together = (score: number) =>
      run(playing(2, { players: { p1: { ...atWall, score }, p2: { ...aboutToBite, score: 2 } } }), 1);
    expect(groupWinners(together(3))).toEqual(['p1']);
    expect(groupWinners(together(2))).toEqual(['p1', 'p2']);
  });

  it('on time, goes to the best score among those still in', () => {
    const out = { out: { reason: 'hitWall' as const, tick: 0 }, score: 99 };
    const state = run(
      playing(4, {
        remainingMs: 50,
        players: { p1: out, p2: { score: 4 }, p3: { score: 7 }, p4: { score: 4 } },
      }),
      1,
    );
    expect(state).toMatchObject({ status: 'over', remainingMs: 0 });
    expect(rankGroup(state)).toEqual([
      { id: 'p3', rank: 1 },
      { id: 'p2', rank: 2 },
      { id: 'p4', rank: 2 },
      { id: 'p1', rank: 4 },
    ]);
  });

  it('ranks those who are out by how long they lasted', () => {
    const outAt = (tick: number) => ({ out: { reason: 'bitSelf' as const, tick } });
    const state = playing(4, { tick: 9, players: { p1: outAt(3), p2: outAt(8), p4: outAt(5) } });
    expect(rankGroup(state).map(({ id }) => id)).toEqual(['p3', 'p2', 'p4', 'p1']);
  });
});

it('always ends with a winner and a valid board, over 200 random games', () => {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  for (let game = 0; game < 200; game++) {
    const count = 2 + (game % 7);
    let state = startGroupGame(
      createGroupGame({ playerIds: ids(count), durationMs: 30_000, tickMs: 150 }, random),
    );
    let outs = 0;
    while (state.status === 'playing') {
      for (const { id } of state.players) {
        if (random() < 0.2) state = queueGroupTurn(state, id, DIRECTIONS[Math.floor(random() * 4)]);
        if (random() < 0.01) state = setAway(state, id, random() < 0.5);
      }
      const step = tickGroup(state, random);
      state = step.state;
      outs += step.events.filter(({ type }) => type === 'out').length;

      const alive = state.players.filter(({ out }) => !out);
      expect(state.foods.length).toBeGreaterThanOrEqual(Math.ceil(alive.length / 2));
      for (const { snake } of alive) {
        expect(snake.some(isOutside)).toBe(false);
        expect(new Set(snake.map(({ x, y }) => `${x},${y}`)).size).toBe(snake.length);
        expect(snake.length).toBeLessThanOrEqual(maxGroupSnakeLength(count));
      }
    }
    expect(outs).toBe(state.players.filter(({ out }) => out).length);
    expect(groupWinners(state).length).toBeGreaterThanOrEqual(1);
  }
});
