// How a snake looks: which snake it is (the pattern) and its color. Looks only:
// the game rules never read this file, so every choice plays exactly the same.

import type { Difficulty } from './constants';

type Shades = {
  head: string;
  base: string;
  /** For markings. */
  light: string;
  dark: string;
};

/** No red: that is the food. */
export const SNAKE_COLORS = {
  green: { label: 'Green', head: '#4ADE80', base: '#22C55E', light: '#BBF7D0', dark: '#15803D' },
  teal: { label: 'Teal', head: '#22D3EE', base: '#06B6D4', light: '#A5F3FC', dark: '#0E7490' },
  blue: { label: 'Blue', head: '#60A5FA', base: '#3B82F6', light: '#BFDBFE', dark: '#1D4ED8' },
  purple: { label: 'Purple', head: '#C084FC', base: '#A855F7', light: '#E9D5FF', dark: '#7E22CE' },
  pink: { label: 'Pink', head: '#F472B6', base: '#EC4899', light: '#FBCFE8', dark: '#BE185D' },
  orange: { label: 'Orange', head: '#FBBF24', base: '#D97706', light: '#FDE68A', dark: '#92400E' },
  yellow: { label: 'Yellow', head: '#FDE047', base: '#EAB308', light: '#FEF9C3', dark: '#A16207' },
  silver: { label: 'Silver', head: '#E2E8F0', base: '#94A3B8', light: '#F8FAFC', dark: '#475569' },
} as const satisfies Record<string, Shades & { label: string }>;

export type SnakeColor = keyof typeof SNAKE_COLORS;

/** One cell of a pattern: its own shade, and maybe a marking on top. */
export type Segment = {
  shade: 'base' | 'light' | 'dark';
  mark?: {
    /** leftSpot and rightSpot sit off-center; taking turns, they make a zigzag. */
    shape: 'dot' | 'square' | 'diamond' | 'stripe' | 'leftSpot' | 'rightSpot';
    shade: 'base' | 'light' | 'dark';
  };
};

type SnakeLook = {
  label: string;
  /** Repeats along the body, starting right behind the head. */
  pattern: readonly Segment[];
  /** The one thing that makes this snake easy to recognize. */
  feature?: 'hood' | 'horns' | 'rattle';
};

const base: Segment = { shade: 'base' };
const light: Segment = { shade: 'light' };
const dark: Segment = { shade: 'dark' };

export const SNAKES = {
  mamba: { label: 'Mamba', pattern: [base] },
  cobra: { label: 'King cobra', pattern: [base, base, light], feature: 'hood' },
  python: {
    label: 'Python',
    pattern: [{ shade: 'base', mark: { shape: 'square', shade: 'dark' } }, base],
  },
  anaconda: {
    label: 'Anaconda',
    pattern: [{ shade: 'dark', mark: { shape: 'dot', shade: 'base' } }],
  },
  viper: {
    label: 'Viper',
    pattern: [
      { shade: 'base', mark: { shape: 'leftSpot', shade: 'dark' } },
      { shade: 'base', mark: { shape: 'rightSpot', shade: 'dark' } },
    ],
    feature: 'horns',
  },
  rattlesnake: {
    label: 'Rattlesnake',
    pattern: [{ shade: 'base', mark: { shape: 'diamond', shade: 'light' } }],
    feature: 'rattle',
  },
  coral: { label: 'Coral snake', pattern: [base, base, light, dark, light] },
  boa: {
    label: 'Boa',
    pattern: [base, dark, { shade: 'dark', mark: { shape: 'dot', shade: 'light' } }, dark],
  },
  garter: {
    label: 'Garter snake',
    pattern: [{ shade: 'dark', mark: { shape: 'stripe', shade: 'light' } }],
  },
  krait: { label: 'Sea krait', pattern: [base, dark] },
} as const satisfies Record<string, SnakeLook>;

export type SnakeKind = keyof typeof SNAKES;

export type Skin = { kind: SnakeKind; color: SnakeColor };

export const DEFAULT_SKIN: Skin = { kind: 'mamba', color: 'green' };

export const SNAKE_KINDS = Object.keys(SNAKES) as SnakeKind[];
export const COLOR_NAMES = Object.keys(SNAKE_COLORS) as SnakeColor[];

/** Reads a saved choice. A missing or unknown value becomes the default. */
export function parseSkin(kind: string | null, color: string | null): Skin {
  return {
    kind: SNAKE_KINDS.find((name) => name === kind) ?? DEFAULT_SKIN.kind,
    color: COLOR_NAMES.find((name) => name === color) ?? DEFAULT_SKIN.color,
  };
}

const RIVALS: Record<Difficulty, SnakeKind> = { easy: 'garter', medium: 'viper', hard: 'cobra' };

/** The computer's snake: one per level, in a color far from the user's. */
export function rivalSkin(userColor: SnakeColor, level: Difficulty): Skin {
  const isWarm = userColor === 'orange' || userColor === 'yellow';
  return { kind: RIVALS[level], color: isWarm ? 'blue' : 'orange' };
}

/** What to draw in one cell of the body. The head (index 0) has no pattern. */
export function segmentAt(kind: SnakeKind, index: number): Segment {
  const { pattern } = SNAKES[kind];
  return pattern[(index - 1) % pattern.length];
}
