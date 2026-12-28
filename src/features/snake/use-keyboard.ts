import type { Direction, GameStatus } from './engine';

export type KeyboardOptions = {
  status: GameStatus;
  onTurn: (direction: Direction) => void;
  onPause: () => void;
  onResume: () => void;
  onPlayAgain: () => void;
};

/** Phones steer by swiping. The real version is in use-keyboard.web.ts. */
export function useKeyboard(_options: KeyboardOptions) {}
