/**
 * Same rule as the phone app: stay quiet when an iPhone is on silent.
 * expo-audio's setAudioModeAsync does nothing on the web, so ask the browser
 * directly. Only Safari supports this; other browsers skip it.
 */
export function respectSilentMode() {
  const { audioSession } = navigator as Navigator & { audioSession?: { type: string } };
  if (audioSession) audioSession.type = 'ambient';
}
