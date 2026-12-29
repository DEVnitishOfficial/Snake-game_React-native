import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { createComputerPlayer } from './computer-player';
import { DIFFICULTIES } from './constants';
import type { Direction } from './engine';
import {
  advanceMatch,
  createMatch,
  type MatchEvent,
  type MatchState,
  pauseMatch,
  queueMatchTurn,
  resumeMatch,
  setMatchSpeed,
  startMatch,
} from './match-engine';
import { type MatchSettings, stepSpeed } from './match-options';

/** After a freeze, carry on from here instead of moving a snake many cells unseen. */
const MAX_FRAME_MS = 250;

/**
 * Runs a match: the counterpart of useSnakeGame. Every frame it tells the
 * engine how much time has passed, and redraws only if something changed.
 */
export function useMatch(
  { durationMs, level }: MatchSettings,
  onEvent: (event: MatchEvent) => void,
) {
  const [match, setMatch] = useState(() => newMatch({ durationMs, level }));

  // A ref always holds the latest state, so the loop never reads a stale copy.
  const matchRef = useRef(match);
  const onEventRef = useRef(onEvent);
  useEffect(() => {
    onEventRef.current = onEvent;
  });

  const update = useCallback((change: (state: MatchState) => MatchState) => {
    const previous = matchRef.current;
    const next = change(previous);
    matchRef.current = next;
    if (looksDifferent(previous, next)) setMatch(next);
  }, []);

  useEffect(() => {
    if (match.status !== 'playing') return;

    const steerComputer = createComputerPlayer(level);
    let last = performance.now();
    let frame = requestAnimationFrame(function loop() {
      const now = performance.now();
      const elapsed = Math.min(now - last, MAX_FRAME_MS);
      last = now;

      let events: MatchEvent[] = [];
      update((state) => {
        const result = advanceMatch(state, elapsed, { steerComputer });
        events = result.events;
        return result.state;
      });
      events.forEach((event) => onEventRef.current(event));
      frame = requestAnimationFrame(loop);
    });

    return () => cancelAnimationFrame(frame);
  }, [match.status, level, update]);

  // Pause if a call comes in, or the user switches apps or browser tabs.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (appState) => {
      if (appState !== 'active') update(pauseMatch);
    });
    return () => subscription.remove();
  }, [update]);

  const turn = useCallback(
    (direction: Direction) => update((state) => startMatch(queueMatchTurn(state, 'user', direction))),
    [update],
  );
  const changeSpeed = useCallback(
    (step: 1 | -1) =>
      update((state) =>
        setMatchSpeed(state, 'user', stepSpeed(state.players.user.tickMs, step)),
      ),
    [update],
  );
  const pause = useCallback(() => update(pauseMatch), [update]);
  const resume = useCallback(() => update(resumeMatch), [update]);
  const restart = useCallback(
    // Keep the speed the user settled on.
    () => update((state) => newMatch({ durationMs, level }, state.players.user.tickMs)),
    [update, durationMs, level],
  );

  return { match, turn, changeSpeed, pause, resume, restart };
}

/** The computer keeps the level's speed. The user starts at it too, then can change it. */
function newMatch({ durationMs, level }: MatchSettings, userTickMs?: number): MatchState {
  const { tickMs } = DIFFICULTIES[level];
  return createMatch({ durationMs, tickMs: { user: userTickMs ?? tickMs, computer: tickMs } });
}

/** Time passes every frame, but the screen changes only on a move, a new speed or a new second. */
function looksDifferent(a: MatchState, b: MatchState): boolean {
  return (
    a.status !== b.status ||
    a.players.user.tickMs !== b.players.user.tickMs ||
    a.players.user.snake !== b.players.user.snake ||
    a.players.computer.snake !== b.players.computer.snake ||
    Math.ceil(a.remainingMs / 1000) !== Math.ceil(b.remainingMs / 1000)
  );
}
