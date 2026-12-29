import { useEffect, useEffectEvent } from 'react';

import type { MatchResult } from './match-engine';

/** Lets the crash be heard before the result: the crash sound lasts this long. */
const CRASH_MS = 450;

type Options = {
  result: MatchResult | null;
  onPlay: (winner: MatchResult['winner']) => void;
  onStop: () => void;
};

/** Plays the ending of a match once, and cuts it short if a new match begins. */
export function useMatchResult({ result, onPlay, onStop }: Options) {
  // Effect events: toggling mute must not play the ending again.
  const play = useEffectEvent(onPlay);
  const stop = useEffectEvent(onStop);

  useEffect(() => {
    if (!result) return;
    const wait = result.reason === 'time' ? 0 : CRASH_MS;
    const timer = setTimeout(() => play(result.winner), wait);
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, [result]);
}
