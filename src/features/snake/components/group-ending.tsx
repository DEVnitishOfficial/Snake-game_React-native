import { useEffect, useMemo, useState } from 'react';

import type { MatchResult } from '../match-engine';
import { useResultSounds } from '../use-game-sounds';
import { useMatchResult } from '../use-match-result';
import { PartyPoppers } from './party-poppers';

type Props = {
  /** Null while the game runs, and for anyone who had no part in it. */
  outcome: 'won' | 'lost' | null;
  /** Time ran out, so there is no crash to wait for. */
  isTimeUp: boolean;
  muted: boolean;
};

/**
 * The sound and party of a group game's end. It lives outside the board and the
 * results, so changing from one to the other doesn't cut the celebration short.
 */
export function GroupEnding({ outcome, isTimeUp, muted }: Props) {
  const { playResult, stopResult } = useResultSounds({ muted });
  const result = useMemo<MatchResult | null>(
    () =>
      outcome && {
        winner: outcome === 'won' ? 'user' : 'computer',
        reason: isTimeUp ? 'time' : 'hitWall',
      },
    [outcome, isTimeUp],
  );
  useMatchResult({ result, onPlay: playResult, onStop: stopResult });

  return outcome === 'won' ? <Fireworks /> : null;
}

const BURSTS = 3;
const BURST_EVERY_MS = 1700;

/** Beating a whole group deserves more than one party popper. */
function Fireworks() {
  const [started, setStarted] = useState(1);
  useEffect(() => {
    if (started >= BURSTS) return;
    const timer = setTimeout(() => setStarted(started + 1), BURST_EVERY_MS);
    return () => clearTimeout(timer);
  }, [started]);

  // Two at a time: an older one has already faded, and would only cost power.
  return [started - 1, started]
    .filter((burst) => burst > 0)
    .map((burst) => <PartyPoppers key={burst} />);
}
