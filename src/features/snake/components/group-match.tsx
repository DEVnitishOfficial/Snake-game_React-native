import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, SHORT_SCREEN, spacing } from '@/constants/theme';

import type { GroupEvent } from '../group-engine';
import { describeWinners } from '../group-options';
import { type PackedGame, unpackCells } from '../group-protocol';
import { formatClock, MAX_SPEED, speedNumber } from '../match-options';
import { DEFAULT_SKIN, SNAKE_COLORS } from '../skins';
import { useGroupControls } from '../use-group-controls';
import { useGameMusic } from '../use-game-music';
import { useKeyboard } from '../use-keyboard';
import { useSwipe } from '../use-swipe';
import { Announcements } from './announcements';
import { Board } from './board';
import { Countdown } from './countdown';
import { GameHeader } from './game-header';
import { Scoreboard } from './scoreboard';
import type { RoomProps } from './waiting-room';
import { WinnerCard } from './winner-card';

type Props = RoomProps & {
  game: PackedGame;
  muted: boolean;
  onToggleMute: () => void;
  subscribeEvents: (listener: (events: GroupEvent[]) => void) => () => void;
};

/**
 * The game itself. It draws what the server sends and sends back turns; it
 * decides nothing. That keeps every player's screen the same.
 */
export function GroupMatch({
  room,
  game,
  myId,
  isConnected,
  muted,
  onToggleMute,
  send,
  subscribeEvents,
  onLeave,
}: Props) {
  const isShort = useWindowDimensions().height < SHORT_SCREEN;
  const { turn, isAppActive } = useGroupControls({ send, subscribeEvents, myId, muted });

  const isPlaying = room.phase === 'playing' && !game.result;
  const isCountdown = !isPlaying && !game.result;
  useGameMusic({
    status: isCountdown ? 'ready' : isPlaying && isAppActive ? 'playing' : 'paused',
    speedProgress: (speedNumber(room.settings.tickMs) - 1) / (MAX_SPEED - 1),
    muted,
  });
  // 'ready': only the steering keys do something. Nobody can pause a group game.
  useKeyboard({ status: 'ready', onTurn: turn });
  const swipe = useSwipe(turn);

  const isOut = game.players.some(({ id, out }) => id === myId && out);
  const isWinner = !!myId && !!game.result?.winners.includes(myId);

  const skinOf = (id: string) => room.members.find((member) => member.id === id)?.skin;
  const mySkin = (myId && skinOf(myId)) || DEFAULT_SKIN;
  const snakes = game.players
    .filter(({ out }) => !out)
    // Drawn last, so my own snake stays visible where snakes cross.
    .sort((a, b) => Number(a.id === myId) - Number(b.id === myId))
    .map(({ id, cells }) => ({
      points: unpackCells(cells),
      skin: skinOf(id) ?? DEFAULT_SKIN,
      isMarked: id === myId,
    }));

  const scoreboard = (
    <Scoreboard
      players={game.players}
      members={room.members}
      myId={myId}
      isColumn={isShort}
    />
  );

  return (
    <SafeAreaView style={styles.container}>
      <GameHeader
        backLabel="Leave"
        onBack={onLeave}
        title={formatClock(game.remainingMs)}
        subtitle="TIME LEFT"
        muted={muted}
        onToggleMute={onToggleMute}
      />

      {/* Swipe anywhere in this area to steer. */}
      <GestureDetector gesture={swipe}>
        <View style={[styles.playArea, isShort && styles.row]}>
          <Board foods={unpackCells(game.foods)} snakes={snakes}>
            {isCountdown && (
              <Countdown
                hint={`You are ${SNAKE_COLORS[mySkin.color].label.toLowerCase()}, with the white circle`}
              />
            )}
            {game.result && (
              <WinnerCard
                title={describeWinners(game.result, room.members, myId)}
                message={isWinner ? 'What a game!' : 'Better luck next time!'}
                isWinner={isWinner}
              />
            )}
            {!isConnected && (
              <View style={styles.lost}>
                <Text style={styles.lostText}>Connection lost. Reconnecting…</Text>
              </View>
            )}
          </Board>
          {isShort && scoreboard}
          <Announcements
            members={room.members}
            myId={myId}
            subscribeEvents={subscribeEvents}
            idleText={isOut && !game.result ? "You're out. Cheer for your friends!" : undefined}
          />
        </View>
      </GestureDetector>

      {!isShort && <View style={styles.footer}>{scoreboard}</View>}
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
  row: {
    flexDirection: 'row',
    gap: spacing.lg,
  },
  footer: {
    paddingBottom: spacing.md,
  },
  lost: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
    backgroundColor: 'rgba(11, 18, 32, 0.82)',
  },
  lostText: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
});
