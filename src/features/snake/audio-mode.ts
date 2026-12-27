import { setAudioModeAsync } from 'expo-audio';

/**
 * App-wide audio rules: only make sound when the phone is not on
 * silent/vibrate, and never stop the user's own music app.
 */
export function respectSilentMode() {
  setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' }).catch(
    () => {},
  );
}
