import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, SHORT_SCREEN, spacing } from '@/constants/theme';
import { Board } from '@/features/snake/components/board';
import { GameHeader } from '@/features/snake/components/game-header';
import { GameOverlay } from '@/features/snake/components/game-overlay';
import { getSpeedProgress } from '@/features/snake/engine';
import { getBestScore, getMuted, saveBestScore, saveMuted } from '@/features/snake/storage';
import { useGameMusic } from '@/features/snake/use-game-music';
import { useGameSounds } from '@/features/snake/use-game-sounds';
import { useKeyboard } from '@/features/snake/use-keyboard';
import { useSnakeGame } from '@/features/snake/use-snake-game';
import { useSwipe } from '@/features/snake/use-swipe';

// Route "/game". The screen wires the pieces together:
// swipes -> game, game events -> sound effects + best score,
// game state -> music.
export default function GameScreen() {
  const isShort = useWindowDimensions().height < SHORT_SCREEN;
  const [muted, setMuted] = useState(getMuted);
  const [best, setBest] = useState(getBestScore);
  const [isNewBest, setIsNewBest] = useState(false);

  const sounds = useGameSounds({ muted });

  const { game, turn, pause, resume, restart } = useSnakeGame({
    onEat: sounds.playEat,
    onGameOver: (score) => {
      sounds.playCrash();
      if (score > best) {
        saveBestScore(score);
        setBest(score);
        setIsNewBest(true);
      }
    },
  });

  useGameMusic({ status: game.status, speedProgress: getSpeedProgress(game.score), muted });

  const swipe = useSwipe(turn);

  const toggleMute = () => {
    setMuted(!muted);
    saveMuted(!muted);
  };
  const playAgain = () => {
    setIsNewBest(false);
    restart();
  };
  useKeyboard({
    status: game.status,
    onTurn: turn,
    onPause: pause,
    onResume: resume,
    onPlayAgain: playAgain,
  });

  const goToMenu = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const overlay = (
    <GameOverlay
      status={game.status}
      isShort={isShort}
      hint="Eat the red dots. Avoid walls and yourself."
      title="Game over"
      badge={isNewBest ? 'NEW BEST!' : undefined}
      stats={[
        { label: 'SCORE', value: game.score },
        { label: 'BEST', value: best },
      ]}
      exitLabel="Menu"
      onResume={resume}
      onPlayAgain={playAgain}
      onExit={goToMenu}
    />
  );

  return (
    <SafeAreaView style={styles.container}>
      <GameHeader
        backLabel="Menu"
        onBack={goToMenu}
        title={game.score}
        subtitle="SCORE"
        muted={muted}
        onToggleMute={toggleMute}
        canPause={game.status === 'playing'}
        onPause={pause}
      />

      {/* Swipe anywhere in this area to steer. */}
      <GestureDetector gesture={swipe}>
        <View style={styles.playArea}>
          <Board
            food={game.food}
            snakes={[{ points: game.snake, color: colors.snake, headColor: colors.snakeHead }]}
          >
            {!isShort && overlay}
          </Board>
          {/* Short screens: spread the card over the whole play area instead. */}
          {isShort && overlay}
        </View>
      </GestureDetector>

      <Text style={styles.footer}>Best {best}</Text>
    </SafeAreaView>
  );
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
    color: colors.textMuted,
    textAlign: 'center',
    fontSize: 16,
    paddingBottom: spacing.lg,
  },
});
