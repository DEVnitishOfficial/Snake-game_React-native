import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SHORT_SCREEN, spacing } from '@/constants/theme';
import { Board } from '@/features/snake/components/board';
import { GameHeader } from '@/features/snake/components/game-header';
import { GameOverlay } from '@/features/snake/components/game-overlay';
import { PartyPoppers } from '@/features/snake/components/party-poppers';
import { SpeedControl } from '@/features/snake/components/speed-control';
import type { MatchResult } from '@/features/snake/match-engine';
import {
  formatClock,
  LEVEL_LABELS,
  MAX_SPEED,
  parseMatchParams,
  speedNumber,
} from '@/features/snake/match-options';
import { rivalSkin, SNAKE_COLORS } from '@/features/snake/skins';
import { getMuted, getSkin, saveMuted } from '@/features/snake/storage';
import { useGameMusic } from '@/features/snake/use-game-music';
import { useGameSounds, useResultSounds } from '@/features/snake/use-game-sounds';
import { useKeyboard } from '@/features/snake/use-keyboard';
import { useMatch } from '@/features/snake/use-match';
import { useMatchResult } from '@/features/snake/use-match-result';
import { useSwipe } from '@/features/snake/use-swipe';

// Route "/match": the user against the computer. Like game.tsx, it only wires
// the pieces together.
export default function MatchScreen() {
  const settings = parseMatchParams(useLocalSearchParams());
  const { width, height } = useWindowDimensions();
  const isShort = height < SHORT_SCREEN;
  const isWide = width >= WIDE_FOOTER;
  const [muted, setMuted] = useState(getMuted);
  const [skin] = useState(getSkin);
  const [rival] = useState(() => rivalSkin(skin.color, settings.level));

  const sounds = useGameSounds({ muted });
  const { playResult, stopResult } = useResultSounds({ muted });
  const { match, turn, changeSpeed, pause, resume, restart } = useMatch(
    settings,
    ({ player, type }) => {
      if (type === 'crashed') sounds.playCrash();
      else if (player === 'user') sounds.playEat();
    },
  );
  const { status, players, result } = match;
  const speed = speedNumber(players.user.tickMs);

  useMatchResult({ result, onPlay: playResult, onStop: stopResult });
  useGameMusic({ status, speedProgress: (speed - 1) / (MAX_SPEED - 1), muted });
  useKeyboard({
    status,
    onTurn: turn,
    onPause: pause,
    onResume: resume,
    onPlayAgain: restart,
    onSpeedChange: changeSpeed,
  });
  const swipe = useSwipe(turn);

  const toggleMute = () => {
    setMuted(!muted);
    saveMuted(!muted);
  };
  const goToSetup = () => (router.canGoBack() ? router.back() : router.replace('/match-setup'));

  const overlay = (
    <GameOverlay
      status={status}
      isShort={isShort}
      hint={`Your snake is ${SNAKE_COLORS[skin.color].label.toLowerCase()}. Eat more red dots than the computer.`}
      title={result ? TITLES[result.winner] : ''}
      note={result ? describeEnd(result) : undefined}
      message={result?.winner === 'computer' ? 'Better luck next time!' : undefined}
      stats={[
        { label: 'YOU', value: players.user.score },
        { label: 'COMPUTER', value: players.computer.score },
      ]}
      exitLabel="Change match"
      onResume={resume}
      onPlayAgain={restart}
      onExit={goToSetup}
    />
  );

  const speedControl = <SpeedControl speed={speed} onChange={changeSpeed} />;

  return (
    <SafeAreaView style={styles.container}>
      <GameHeader
        backLabel="Setup"
        onBack={goToSetup}
        title={formatClock(match.remainingMs)}
        subtitle="TIME LEFT"
        muted={muted}
        onToggleMute={toggleMute}
        canPause={status === 'playing'}
        onPause={pause}
      />

      {/* Swipe anywhere in this area to steer. */}
      <GestureDetector gesture={swipe}>
        <View style={styles.playArea}>
          <Board
            foods={[match.food]}
            snakes={[
              // Drawn first, so the user's snake stays visible where they cross.
              { points: players.computer.snake, skin: rival },
              { points: players.user.snake, skin },
            ]}
          >
            {!isShort && overlay}
          </Board>
          {/* Short screens: spread the card over the whole play area instead. */}
          {isShort && overlay}
        </View>
      </GestureDetector>

      {/* One row where it fits, to leave the board more height. */}
      <View style={styles.footer}>
        <View style={styles.scores}>
          <Text
            style={[
              styles.score,
              { color: SNAKE_COLORS[skin.color].head },
              isWide && styles.scoreLeft,
            ]}
          >
            You {players.user.score}
          </Text>
          {isWide && speedControl}
          <Text
            style={[
              styles.score,
              { color: SNAKE_COLORS[rival.color].head },
              isWide && styles.scoreRight,
            ]}
          >
            Computer ({LEVEL_LABELS[settings.level]}) {players.computer.score}
          </Text>
        </View>
        {!isWide && speedControl}
      </View>

      {result?.winner === 'user' && <PartyPoppers />}
    </SafeAreaView>
  );
}

/** From this width, the scores and the speed buttons share one row. */
const WIDE_FOOTER = 600;

const TITLES: Record<MatchResult['winner'], string> = {
  user: 'You win!',
  computer: 'Computer wins',
  draw: "It's a draw",
};

function describeEnd({ winner, reason }: MatchResult): string {
  if (reason === 'time') return "Time's up";
  if (winner === 'draw') return 'Both snakes crashed';
  const loser = winner === 'user' ? 'The computer' : 'You';
  if (reason === 'hitWall') return `${loser} hit a wall`;
  return winner === 'user' ? 'The computer bit itself' : 'You bit yourself';
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing.md,
  },
  playArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingBottom: spacing.md,
  },
  scores: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
  },
  score: {
    fontSize: 16,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  // Equal-width sides keep the speed buttons still while the scores grow.
  scoreLeft: {
    flex: 1,
    textAlign: 'right',
  },
  scoreRight: {
    flex: 1,
  },
});
