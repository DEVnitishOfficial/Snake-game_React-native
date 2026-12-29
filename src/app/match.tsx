import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, SHORT_SCREEN, spacing } from '@/constants/theme';
import { Board } from '@/features/snake/components/board';
import { GameHeader } from '@/features/snake/components/game-header';
import { GameOverlay } from '@/features/snake/components/game-overlay';
import type { MatchResult } from '@/features/snake/match-engine';
import { formatClock, LEVEL_LABELS, parseMatchParams } from '@/features/snake/match-options';
import { getMuted, saveMuted } from '@/features/snake/storage';
import { useGameMusic } from '@/features/snake/use-game-music';
import { useGameSounds } from '@/features/snake/use-game-sounds';
import { useKeyboard } from '@/features/snake/use-keyboard';
import { useMatch } from '@/features/snake/use-match';
import { useSwipe } from '@/features/snake/use-swipe';

// Route "/match": the user against the computer. Like game.tsx, it only wires
// the pieces together.
export default function MatchScreen() {
  const settings = parseMatchParams(useLocalSearchParams());
  const isShort = useWindowDimensions().height < SHORT_SCREEN;
  const [muted, setMuted] = useState(getMuted);

  const sounds = useGameSounds({ muted });
  const { match, turn, pause, resume, restart } = useMatch(settings, ({ player, type }) => {
    if (type === 'crashed') sounds.playCrash();
    else if (player === 'user') sounds.playEat();
  });
  const { status, players, result } = match;

  useGameMusic({ status, speedProgress: 0, muted });
  useKeyboard({ status, onTurn: turn, onPause: pause, onResume: resume, onPlayAgain: restart });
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
      hint="Your snake is green. Eat more red dots than the computer."
      title={result ? TITLES[result.winner] : ''}
      note={result ? describeEnd(result) : undefined}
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
            food={match.food}
            snakes={[
              // Drawn first, so the user's snake stays visible where they cross.
              { points: players.computer.snake, color: colors.rival, headColor: colors.rivalHead },
              { points: players.user.snake, color: colors.snake, headColor: colors.snakeHead },
            ]}
          >
            {!isShort && overlay}
          </Board>
          {/* Short screens: spread the card over the whole play area instead. */}
          {isShort && overlay}
        </View>
      </GestureDetector>

      <View style={styles.scores}>
        <Text style={[styles.score, styles.user]}>You {players.user.score}</Text>
        <Text style={[styles.score, styles.computer]}>
          Computer ({LEVEL_LABELS[settings.level]}) {players.computer.score}
        </Text>
      </View>
    </SafeAreaView>
  );
}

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
  scores: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.lg,
    paddingBottom: spacing.lg,
  },
  score: {
    fontSize: 16,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  user: {
    color: colors.snakeHead,
  },
  computer: {
    color: colors.rivalHead,
  },
});
