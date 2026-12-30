import { GRID_SIZE, MIN_TICK_MS, START_TICK_MS } from '../constants';
import {
  createGame,
  type Direction,
  type GameState,
  getTickMs,
  pauseGame,
  placeFood,
  queueTurn,
  resumeGame,
  startGame,
  tick,
} from '../engine';

/** Always picks the first empty cell, so food placement is predictable. */
const first = () => 0;

const playing = (changes: Partial<GameState> = {}): GameState => ({
  ...startGame(createGame(first)),
  ...changes,
});

describe('classic game', () => {
  it('starts ready, with a 3-cell snake facing right', () => {
    const game = createGame(first);
    expect(game).toEqual({
      snake: [
        { x: 7, y: 10 },
        { x: 6, y: 10 },
        { x: 5, y: 10 },
      ],
      direction: 'right',
      queuedTurns: [],
      food: { x: 0, y: 0 },
      score: 0,
      status: 'ready',
    });
  });

  it('moves one cell without growing', () => {
    const { state, event } = tick(playing());
    expect(event).toBe('moved');
    expect(state.snake).toEqual([
      { x: 8, y: 10 },
      { x: 7, y: 10 },
      { x: 6, y: 10 },
    ]);
  });

  it('grows, scores and gets new food when it eats', () => {
    const { state, event } = tick(playing({ food: { x: 8, y: 10 } }), first);
    expect(event).toBe('ate');
    expect(state.snake).toHaveLength(4);
    expect(state.score).toBe(1);
    expect(state.food).toEqual({ x: 0, y: 0 });
  });

  const last = GRID_SIZE - 1;
  it.each([
    ['right', { x: last, y: 3 }, { x: 0, y: 3 }],
    ['left', { x: 0, y: 3 }, { x: last, y: 3 }],
    ['up', { x: 3, y: 0 }, { x: 3, y: last }],
    ['down', { x: 3, y: last }, { x: 3, y: 0 }],
  ] as const)('goes through the %s wall and comes in on the opposite side', (direction, from, to) => {
    const { state, event } = tick(playing({ snake: [from], direction }));
    expect(event).toBe('moved');
    expect(state.snake).toEqual([to]);
  });

  it('can eat and bite itself across the edge', () => {
    const snake = [{ x: last, y: 3 }, { x: last - 1, y: 3 }];
    expect(tick(playing({ snake, food: { x: 0, y: 3 } })).event).toBe('ate');

    // As long as the row, plus one: straight on is its own body.
    const wrapped = Array.from({ length: GRID_SIZE + 1 }, (_, i) =>
      i < GRID_SIZE ? { x: last - i, y: 3 } : { x: 0, y: 4 },
    );
    expect(tick(playing({ snake: wrapped })).event).toBe('crashed');
  });

  const curled = [
    { x: 5, y: 5 },
    { x: 5, y: 6 },
    { x: 6, y: 6 },
    { x: 6, y: 5 },
  ];

  it('ends when it bites itself', () => {
    const { event } = tick(playing({ snake: [...curled, { x: 7, y: 5 }], direction: 'up', queuedTurns: ['right'] }));
    expect(event).toBe('crashed');
  });

  it('may step into the cell its tail is leaving', () => {
    const { event } = tick(playing({ snake: curled, direction: 'up', queuedTurns: ['right'] }));
    expect(event).toBe('moved');
  });

  it('ignores U-turns, repeats and a third queued turn', () => {
    const turn = (state: GameState, ...turns: Direction[]) => turns.reduce(queueTurn, state);
    expect(turn(playing(), 'left', 'right').queuedTurns).toEqual([]);
    expect(turn(playing(), 'up', 'down').queuedTurns).toEqual(['up']);
    expect(turn(playing(), 'up', 'left', 'down').queuedTurns).toEqual(['up', 'left']);
  });

  it('does nothing while paused, and forgets queued turns on resume', () => {
    const paused = pauseGame(playing({ queuedTurns: ['up'] }));
    expect(tick(paused)).toEqual({ state: paused, event: null });
    expect(resumeGame(paused)).toMatchObject({ status: 'playing', queuedTurns: [] });
  });

  it('is won when the snake fills the board', () => {
    const cells = Array.from({ length: GRID_SIZE ** 2 }, (_, i) => ({
      x: i % GRID_SIZE,
      y: Math.floor(i / GRID_SIZE),
    }));
    expect(placeFood(cells)).toBeNull();

    const [food, ...rest] = cells;
    const { state, event } = tick(playing({ snake: rest, food, direction: 'left' }));
    expect(event).toBe('ate');
    expect(state.status).toBe('over');
  });

  it('speeds up with the score, up to a limit', () => {
    expect(getTickMs(0)).toBe(START_TICK_MS);
    expect(getTickMs(10)).toBeLessThan(START_TICK_MS);
    expect(getTickMs(1000)).toBe(MIN_TICK_MS);
  });
});
