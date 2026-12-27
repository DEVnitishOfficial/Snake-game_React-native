import type { AudioPlayer } from 'expo-audio';
import { useEffect, useRef } from 'react';

// The moments browsers accept as "the user interacted". A finger still moving
// (mid-swipe) does not count, so a swipe unlocks sound when the finger lifts.
const GESTURES = ['touchend', 'click', 'keydown'] as const;

/**
 * Browsers, Safari most of all, block a sound until it has been played once
 * during a tap or key press. On the first one, start the player if it should
 * already be playing, or play it silently for an instant to unlock it.
 */
export function useAudioUnlock(player: AudioPlayer, shouldPlay: boolean) {
  const shouldPlayRef = useRef(shouldPlay);
  useEffect(() => {
    shouldPlayRef.current = shouldPlay;
  });

  useEffect(() => {
    const removeListeners = () =>
      GESTURES.forEach((name) => window.removeEventListener(name, unlock, { capture: true }));

    function unlock() {
      removeListeners();
      if (shouldPlayRef.current) {
        player.play();
      } else if (player.paused) {
        primeSilently(player);
      }
    }

    GESTURES.forEach((name) => window.addEventListener(name, unlock, { capture: true }));
    return removeListeners;
  }, [player]);
}

function primeSilently(player: AudioPlayer) {
  player.muted = true;
  player.play();
  player.pause();
  player.muted = false;
}
