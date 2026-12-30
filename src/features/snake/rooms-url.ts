/**
 * The room server on the internet, also used in development, so nothing extra has
 * to run. Null hides group play everywhere.
 */
const LIVE_URL: string | null = 'wss://snake-rush-rooms.pages.dev';

/**
 * To work on the server itself, start the app with EXPO_PUBLIC_ROOMS_URL set to a
 * local one, such as ws://localhost:8787.
 */
export const ROOMS_URL = process.env.EXPO_PUBLIC_ROOMS_URL ?? LIVE_URL;
