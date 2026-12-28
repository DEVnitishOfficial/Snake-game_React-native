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

/** Snakes stop growing here, so two of them fit the board in a long match. */
export const MAX_MATCH_SNAKE_LENGTH = 40;
