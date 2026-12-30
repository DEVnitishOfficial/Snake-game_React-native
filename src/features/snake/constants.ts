// Rules of the game live here, separate from how it looks.
// Tweak these numbers to change how the game feels.

/** The board is GRID_SIZE x GRID_SIZE cells. */
export const GRID_SIZE = 20;

/** How many cells long the snake is at the start. */
export const INITIAL_SNAKE_LENGTH = 3;

/** Milliseconds between moves at the start. Lower = faster. */
export const START_TICK_MS = 170;

/** The fastest the snake can ever go. */
export const MIN_TICK_MS = 70;

/** How much faster (in ms) each food makes the snake. */
export const SPEEDUP_PER_FOOD_MS = 4;

// --- Match: player vs computer ---

const SECOND = 1000;
const MINUTE = 60 * SECOND;

/** The match lengths a player can choose, in milliseconds. */
export const MATCH_DURATIONS_MS = [
  30 * SECOND,
  1 * MINUTE,
  5 * MINUTE,
  10 * MINUTE,
  20 * MINUTE,
  30 * MINUTE,
  60 * MINUTE,
] as const;

/**
 * The speeds a player can switch between during a match, as milliseconds between
 * moves. Each is about a sixth faster than the last, so every step feels alike.
 * Includes every computer speed below, because a match starts at the same speed.
 */
export const MATCH_SPEEDS_MS = [300, 250, 210, 180, 150, 125, 100, 85, 70] as const;

/** Snakes stop growing here, so two of them fit the board in a long match. */
export const MAX_MATCH_SNAKE_LENGTH = 40;

/**
 * How strong the computer player is. Tuned by simulating matches: alone on the
 * board it eats about 18 (easy), 33 (medium) or 55 (hard) foods a minute.
 * Easy sometimes traps itself in a long match, medium rarely, hard almost never.
 */
export const DIFFICULTIES = {
  easy: { tickMs: 210, wanderChance: 0.3, carelessChance: 0.02 },
  medium: { tickMs: 150, wanderChance: 0.12, carelessChance: 0.01 },
  hard: { tickMs: 100, wanderChance: 0.02, carelessChance: 0 },
} as const satisfies Record<string, DifficultySettings>;

export type Difficulty = keyof typeof DIFFICULTIES;

type DifficultySettings = {
  /** Milliseconds between its moves. Lower = faster. */
  tickMs: number;
  /** How often it wanders instead of heading for the food (0 = never, 1 = always). */
  wanderChance: number;
  /** How often it forgets to check for a way out, and so may trap itself (0 to 1). */
  carelessChance: number;
};

// --- Group: 2 to 8 friends in one room ---

export const MIN_GROUP_PLAYERS = 2;
export const MAX_GROUP_PLAYERS = 8;

/**
 * The speeds a host can choose. The fastest match speeds are left out: every
 * turn travels over the internet, and would often arrive a move too late.
 */
export const GROUP_SPEEDS_MS = MATCH_SPEEDS_MS.filter((ms) => ms >= 125);

/**
 * All snakes of a group game together stop growing here: 40 cells each for up to
 * 4 players, 20 each for 8. More would hide the board and be slow on older phones.
 */
export const MAX_GROUP_CELLS = 160;

/** One food on the board for every this many snakes still in, so food stays a race. */
export const SNAKES_PER_FOOD = 2;

/** "3, 2, 1" before the snakes move. */
export const COUNTDOWN_MS = 3 * SECOND;

/** How long a player may be disconnected in one game, added up, before going out. */
export const MAX_AWAY_MS = 10 * SECOND;

export const MAX_NAME_LENGTH = 12;
export const ROOM_CODE_LENGTH = 5;
