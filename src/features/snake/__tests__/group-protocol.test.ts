import { GRID_SIZE, MATCH_DURATIONS_MS, GROUP_SPEEDS_MS } from '../constants';
import { createGroupGame, leaveGroupGame } from '../group-engine';
import {
  cleanName,
  createRoomCode,
  DEFAULT_GROUP,
  packGame,
  parseClientMessage,
  parseRoomCode,
  unpackCells,
} from '../group-protocol';
import { DEFAULT_SKIN } from '../skins';

const parse = (message: unknown) => parseClientMessage(JSON.stringify(message));

describe('room codes', () => {
  it('makes codes it can read back', () => {
    for (let i = 0; i < 200; i++) {
      const code = createRoomCode(Math.random);
      expect(parseRoomCode(code)).toBe(code);
    }
  });

  it('forgives small letters, spaces and dashes', () => {
    expect(parseRoomCode(' k7-pq2 ')).toBe('K7PQ2');
  });

  it.each(['', 'K7PQ', 'K7PQ22', 'K7PQ0', 'K7PQ!'])('rejects %p', (text) => {
    expect(parseRoomCode(text)).toBeNull();
  });
});

describe('names', () => {
  it.each([
    ['  Ravi   Kumar ', 'Ravi Kumar'],
    ['Ravi\nKumar', 'Ravi Kumar'],
    ['नीतीश', 'नीतीश'],
    ['क्\u200dष', 'क्\u200dष'],
    ['🐍', '🐍'],
    ['abcdefghijklmnop', 'abcdefghijkl'],
    // This invisible character would make the text after it run backwards.
    ['Ravi\u202e', 'Ravi'],
    ['\u200b\u200d', ''],
    ['   ', ''],
  ])('cleans %p', (typed, clean) => {
    expect(cleanName(typed)).toBe(clean);
  });
});

describe('messages from players', () => {
  it('reads valid ones', () => {
    expect(parse({ type: 'turn', direction: 'up' })).toEqual({ type: 'turn', direction: 'up' });
    expect(parse({ type: 'start', extra: 1 })).toEqual({ type: 'start' });
    expect(parse({ type: 'settings', ...DEFAULT_GROUP })).toEqual({
      type: 'settings',
      ...DEFAULT_GROUP,
    });
  });

  it('takes a change of one setting, and drops an invalid one', () => {
    const durationMs = MATCH_DURATIONS_MS[0];
    const tickMs = GROUP_SPEEDS_MS[0];
    expect(parse({ type: 'settings', durationMs })).toEqual({ type: 'settings', durationMs });
    expect(parse({ type: 'settings', durationMs: 1, tickMs })).toEqual({ type: 'settings', tickMs });
  });

  it('replaces an unknown snake with the default one', () => {
    expect(parse({ type: 'join', name: 'Ravi', skin: { kind: 'dragon', color: 5 } })).toEqual({
      type: 'join',
      name: 'Ravi',
      skin: DEFAULT_SKIN,
    });
    expect(parse({ type: 'join', name: 'Ravi', skin: null })).toMatchObject({ skin: DEFAULT_SKIN });
  });

  it('ignores everything else', () => {
    expect(parseClientMessage('not json')).toBeNull();
    for (const bad of [
      null,
      5,
      [],
      {},
      { type: 'cheat' },
      { type: 'join', name: 5 },
      { type: 'turn', direction: 'toString' },
      { type: 'settings' },
      { type: 'settings', durationMs: 1, tickMs: 1 },
    ]) {
      expect(parse(bad)).toBeNull();
    }
  });

  it('has default settings a host could also choose', () => {
    expect(parse({ type: 'settings', ...DEFAULT_GROUP })).not.toBeNull();
  });
});

describe('the packed game', () => {
  const game = createGroupGame({ playerIds: ['a', 'b'], durationMs: 60_000, tickMs: 180 });

  it('unpacks to the same cells', () => {
    const packed = packGame(game);
    expect(packed.players.map(({ cells }) => unpackCells(cells))).toEqual(
      game.players.map(({ snake }) => snake),
    );
    expect(unpackCells(packed.foods)).toEqual(game.foods);
    expect(unpackCells([GRID_SIZE * GRID_SIZE - 1])).toEqual([
      { x: GRID_SIZE - 1, y: GRID_SIZE - 1 },
    ]);
  });

  it('has a result only when the game is over', () => {
    expect(packGame(game).result).toBeNull();
    expect(packGame(leaveGroupGame(game, 'a').state).result).toEqual({
      winners: ['b'],
      ranking: [
        { id: 'b', rank: 1 },
        { id: 'a', rank: 2 },
      ],
    });
  });
});
