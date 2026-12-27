import { useEffect, useRef } from 'react';

import type { Direction } from './engine';
import type { KeyboardOptions } from './use-keyboard';

// `code` is the key's position, so WASD also works on non-QWERTY keyboards.
const TURNS: Record<string, Direction | undefined> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  KeyW: 'up',
  KeyS: 'down',
  KeyA: 'left',
  KeyD: 'right',
};

/** Arrows/WASD steer, Space or P pauses and resumes, Enter plays again. */
export function useKeyboard(options: KeyboardOptions) {
  // Always call the latest callbacks without re-adding the listener.
  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      // Leave browser shortcuts such as Ctrl+W alone.
      if (event.ctrlKey || event.metaKey || event.altKey) return;

      const { status, onTurn, onPause, onResume, onPlayAgain } = optionsRef.current;

      const direction = TURNS[event.code];
      if (direction) {
        event.preventDefault(); // Arrow keys would scroll the page.
        onTurn(direction);
        return;
      }

      // Someone using Tab has a button selected: let Space/Enter press it.
      const isActivateKey = event.code === 'Space' || event.code === 'Enter';
      const target = event.target instanceof Element ? event.target : null;
      if (isActivateKey && target?.matches('[role="button"]:focus-visible, button:focus-visible')) {
        return;
      }

      let action: (() => void) | undefined;
      if (event.code === 'Space' || event.code === 'KeyP') {
        if (status === 'playing') action = onPause;
        if (status === 'paused') action = onResume;
      } else if (event.code === 'Enter') {
        if (status === 'paused') action = onResume;
        if (status === 'over') action = onPlayAgain;
      }
      if (!action) return;

      // Stop a previously clicked button from also reacting to this key.
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) action();
    };

    window.addEventListener('keydown', onKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', onKeyDown, { capture: true });
  }, []);
}
