import type { Direction, GameStatus } from './engine';

export type KeyboardOptions = {
  status: GameStatus;
  onTurn: (direction: Direction) => void;
  onPause: () => void;
  onResume: () => void;
  onPlayAgain: () => void;
  /** Only for modes where the user sets the speed. */
  onSpeedChange?: (step: 1 | -1) => void;
};

/** Phones steer by swiping. The real version is in use-keyboard.web.ts. */
export function useKeyboard(_options: KeyboardOptions) {}
