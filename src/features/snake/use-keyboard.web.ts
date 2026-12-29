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

// `key` is the printed character, because + and − move around between layouts.
// = and _ share a key with them, so Shift doesn't matter.
const SPEED_STEPS: Record<string, 1 | -1 | undefined> = { '+': 1, '=': 1, '-': -1, _: -1 };

/** Arrows/WASD steer, + and − change speed, Space or P pauses and resumes, Enter plays again. */
export function useKeyboard(options: KeyboardOptions) {
  // Always call the latest callbacks without re-adding the listener.
  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  });

  useEffect(() => {
    // Was the selected button reached with Tab? :focus-visible can't tell: after
    // a mouse click, Chrome turns it on as soon as any key is pressed.
    let usesTab = false;
    const onPointerDown = () => {
      usesTab = false;
    };

    // Browsers click the selected button when Space is released, not pressed, so
    // a key we already acted on must be stopped on the way up too.
    let handledKey = '';
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code === handledKey) event.preventDefault();
      handledKey = '';
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === 'Tab') usesTab = true;

      // Leave browser shortcuts such as Ctrl+W alone.
      if (event.ctrlKey || event.metaKey || event.altKey) return;

      const { status, onTurn, onPause, onResume, onPlayAgain, onSpeedChange } =
        optionsRef.current;

      const direction = TURNS[event.code];
      if (direction) {
        event.preventDefault(); // Arrow keys would scroll the page.
        onTurn(direction);
        return;
      }

      const speedStep = SPEED_STEPS[event.key];
      if (speedStep) {
        if (!event.repeat) onSpeedChange?.(speedStep);
        return;
      }

      // Someone using Tab has a button selected: let Space/Enter press it.
      const isActivateKey = event.code === 'Space' || event.code === 'Enter';
      const target = event.target instanceof Element ? event.target : null;
      if (isActivateKey && usesTab && target?.matches('[role="button"], button')) return;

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
      handledKey = event.code;
      if (!event.repeat) action();
    };

    window.addEventListener('keydown', onKeyDown, { capture: true });
    window.addEventListener('keyup', onKeyUp, { capture: true });
    window.addEventListener('pointerdown', onPointerDown, { capture: true });
    return () => {
      window.removeEventListener('keydown', onKeyDown, { capture: true });
      window.removeEventListener('keyup', onKeyUp, { capture: true });
      window.removeEventListener('pointerdown', onPointerDown, { capture: true });
    };
  }, []);
}
