import {
  COLOR_NAMES,
  DEFAULT_SKIN,
  parseSkin,
  rivalSkin,
  segmentAt,
  SNAKE_KINDS,
  SNAKES,
} from '../skins';

it('offers 10 snakes, each with its own name and pattern', () => {
  const unique = (values: string[]) => new Set(values).size;
  expect(SNAKE_KINDS).toHaveLength(10);
  expect(unique(SNAKE_KINDS.map((kind) => SNAKES[kind].label))).toBe(10);
  expect(unique(SNAKE_KINDS.map((kind) => JSON.stringify(SNAKES[kind].pattern)))).toBe(10);
});

it('reads back every saved choice', () => {
  for (const kind of SNAKE_KINDS) {
    for (const color of COLOR_NAMES) expect(parseSkin(kind, color)).toEqual({ kind, color });
  }
});

it.each([
  [null, null],
  ['toString', 'red'],
])('falls back to the default for %s, %s', (kind, color) => {
  expect(parseSkin(kind, color)).toEqual(DEFAULT_SKIN);
});

it('never gives the computer the color of the user', () => {
  for (const color of COLOR_NAMES) expect(rivalSkin(color, 'hard').color).not.toBe(color);
});

it('repeats the pattern along the whole body', () => {
  const shades = Array.from({ length: 6 }, (_, i) => segmentAt('cobra', i + 1).shade);
  expect(shades).toEqual(['base', 'base', 'light', 'base', 'base', 'light']);
});
