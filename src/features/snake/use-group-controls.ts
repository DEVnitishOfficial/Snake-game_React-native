import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react';
import { AppState } from 'react-native';

import type { Direction } from './engine';
import type { GroupEvent } from './group-engine';
import type { ClientMessage } from './group-protocol';
import { useGameSounds, useOutSound } from './use-game-sounds';

/** Holding a key down repeats it up to 60 times a second. The server needs it once. */
const SAME_TURN_MS = 100;

type Options = {
  send: (message: ClientMessage) => void;
  subscribeEvents: (listener: (events: GroupEvent[]) => void) => () => void;
  myId: string | null;
  muted: boolean;
};

/** Sends my turns to the server, and turns what happened into sounds. */
export function useGroupControls({ send, subscribeEvents, myId, muted }: Options) {
  const lastTurn = useRef<{ direction: Direction; at: number } | null>(null);
  const sounds = useGameSounds({ muted });
  const playOut = useOutSound({ muted });
  const [isAppActive, setIsAppActive] = useState(AppState.currentState !== 'background');

  const turn = useCallback(
    (direction: Direction) => {
      const last = lastTurn.current;
      const now = Date.now();
      if (last?.direction === direction && now - last.at < SAME_TURN_MS) return;
      lastTurn.current = { direction, at: now };
      send({ type: 'turn', direction });
    },
    [send],
  );

  const handleEvents = useEffectEvent((events: GroupEvent[]) => {
    const happened = (type: GroupEvent['type'], toMe: boolean) =>
      events.some((event) => event.type === type && (event.playerId === myId) === toMe);
    // One sound at a time, the most important one.
    if (happened('out', true)) sounds.playCrash();
    else if (happened('out', false)) playOut();
    else if (happened('ate', true)) sounds.playEat();
  });
  useEffect(() => subscribeEvents((events) => handleEvents(events)), [subscribeEvents]);

  // The game goes on without us, but the music shouldn't.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) =>
      setIsAppActive(state === 'active'),
    );
    return () => subscription.remove();
  }, []);

  return { turn, isAppActive };
}
