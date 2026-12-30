import { type AudioPlayer, useAudioPlayer } from 'expo-audio';
import { useCallback, useEffect } from 'react';

import { respectSilentMode } from './audio-mode';
import type { MatchResult } from './match-engine';
import { useAudioUnlock } from './use-audio-unlock';

const EAT_SOUND = require('../../../assets/sounds/eat.wav');
const CRASH_SOUND = require('../../../assets/sounds/crash.wav');
const OUT_SOUND = require('../../../assets/sounds/out.wav');
const WIN_SOUND = require('../../../assets/sounds/win.wav');
const DRAW_SOUND = require('../../../assets/sounds/draw.wav');
const LOSE_SOUND = require('../../../assets/sounds/lose.wav');

/**
 * Short sound effects, triggered by game EVENTS (ate, crashed).
 * Background music lives in use-game-music.ts because it follows game STATE.
 */
export function useGameSounds({ muted }: { muted: boolean }) {
  // Players are released automatically when the screen closes.
  const eatPlayer = useAudioPlayer(EAT_SOUND);
  const crashPlayer = useAudioPlayer(CRASH_SOUND);

  useAudioUnlock(eatPlayer, false);
  useAudioUnlock(crashPlayer, false);

  useEffect(respectSilentMode, []);

  const playEat = useCallback(() => {
    if (!muted) playFromStart(eatPlayer);
  }, [eatPlayer, muted]);

  const playCrash = useCallback(() => {
    if (!muted) playFromStart(crashPlayer);
  }, [crashPlayer, muted]);

  return { playEat, playCrash };
}

/** Someone else went out of a group game. My own end has the crash sound. */
export function useOutSound({ muted }: { muted: boolean }) {
  const player = useAudioPlayer(OUT_SOUND);
  useAudioUnlock(player, false);

  return useCallback(() => {
    if (!muted) playFromStart(player);
  }, [player, muted]);
}

/** How a match ended: a celebration, a shrug or a sad trombone. */
export function useResultSounds({ muted }: { muted: boolean }) {
  const winPlayer = useAudioPlayer(WIN_SOUND);
  const drawPlayer = useAudioPlayer(DRAW_SOUND);
  const losePlayer = useAudioPlayer(LOSE_SOUND);

  useAudioUnlock(winPlayer, false);
  useAudioUnlock(drawPlayer, false);
  useAudioUnlock(losePlayer, false);

  const players = { user: winPlayer, draw: drawPlayer, computer: losePlayer };
  const stopResult = () => Object.values(players).forEach((player) => player.pause());

  // Muting during the ending silences it straight away.
  useEffect(() => {
    if (!muted) return;
    [winPlayer, drawPlayer, losePlayer].forEach((player) => player.pause());
  }, [muted, winPlayer, drawPlayer, losePlayer]);

  return {
    playResult: (winner: MatchResult['winner']) => {
      if (!muted) playFromStart(players[winner]);
    },
    stopResult,
  };
}

/** Rewind and play, so rapid repeats always sound from the beginning. */
export function playFromStart(player: AudioPlayer) {
  rewind(player);
  player.play();
}

export function rewind(player: AudioPlayer) {
  player.seekTo(0).catch(() => {});
}
