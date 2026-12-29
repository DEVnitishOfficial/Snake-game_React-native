import Constants from 'expo-constants';

/**
 * The room server on the internet. Null until it is deployed: the released app
 * and website then don't show group play at all.
 */
const LIVE_URL: string | null = null;

/** Where `npm run dev` in server/ listens. */
const DEV_PORT = 8787;

/** Where the room server is, or null if there is none. */
export const ROOMS_URL = process.env.EXPO_PUBLIC_ROOMS_URL ?? LIVE_URL ?? getDevUrl();

/** In development the server runs on the computer that also serves the app. */
function getDevUrl(): string | null {
  if (!__DEV__) return null;
  const host = Constants.expoConfig?.hostUri?.split(':')[0] ?? 'localhost';
  return `ws://${host}:${DEV_PORT}`;
}
