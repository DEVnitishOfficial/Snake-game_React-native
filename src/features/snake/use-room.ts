import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import type { ClientMessage } from './group-protocol';
import { RoomClient } from './room-client';
import { getSeat, saveSeat } from './room-seat';
import type { Skin } from './skins';

type Options = { serverUrl: string; name: string; skin: Skin; code?: string };

/** In the room for as long as the screen is open. Leaving the screen leaves the room. */
export function useRoom(options: Options) {
  // Created once: the code in the URL changes when a new room gets its code.
  const [client] = useState(() => {
    const seat = getSeat();
    const key = seat && seat.code === options.code ? seat.key : undefined;
    return new RoomClient({ ...options, key, onSeat: saveSeat });
  });
  const state = useSyncExternalStore(client.subscribe, client.getState, client.getState);

  useEffect(() => {
    client.open();
    const subscription = AppState.addEventListener('change', (appState) => {
      if (appState === 'active') client.wake();
    });
    return () => {
      subscription.remove();
      client.leave();
    };
  }, [client]);

  const send = useCallback((message: ClientMessage) => client.send(message), [client]);

  return {
    ...state,
    send,
    retry: () => client.open(),
    subscribeEvents: client.subscribeEvents,
  };
}
