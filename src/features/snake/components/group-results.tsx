import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ChoiceScreen } from '@/components/choice-screen';
import { colors, radius, spacing } from '@/constants/theme';

import { describeWinners, OUT_TEXTS } from '../group-options';
import type { PackedGame } from '../group-protocol';
import { DEFAULT_SKIN } from '../skins';
import { SnakePreview } from './snake-preview';
import { type RoomProps, StartButton } from './waiting-room';

type Props = RoomProps & {
  game: PackedGame;
  result: NonNullable<PackedGame['result']>;
  onShowRoom: () => void;
};

/** After a game: who won, and how everyone else did. */
export function GroupResults({ game, result, onShowRoom, onLeave, ...room }: Props) {
  const { members } = room.room;
  const isWinner = !!room.myId && result.winners.includes(room.myId);
  const ending = game.remainingMs > 0 ? 'Last snake alive' : "Time's up";

  return (
    <ChoiceScreen
      backLabel="Leave"
      onBack={onLeave}
      title={describeWinners(result, members, room.myId)}
      description={isWinner ? `🏆 ${ending}` : `${ending}. Better luck next time!`}
      footer={
        <>
          <StartButton label="PLAY AGAIN" {...room} />
          <Pressable accessibilityRole="button" hitSlop={12} onPress={onShowRoom}>
            <Text style={styles.link}>Room code and settings</Text>
          </Pressable>
        </>
      }
    >
      <View style={styles.list}>
        {result.ranking.map(({ id, rank }) => {
          const member = members.find((other) => other.id === id);
          const player = game.players.find((other) => other.id === id);
          return (
            <View key={id} style={[styles.row, id === room.myId && styles.mine]}>
              <Text style={styles.rank}>{rank}</Text>
              <SnakePreview skin={member?.skin ?? DEFAULT_SKIN} length={3} cellSize={14} />
              <View style={styles.who}>
                <Text numberOfLines={1} style={styles.name}>
                  {member?.name}
                </Text>
                <Text style={styles.note}>
                  {player?.out ? OUT_TEXTS[player.out.reason] : 'Made it to the end'}
                </Text>
              </View>
              <Text style={styles.score}>{player?.score}</Text>
            </View>
          );
        })}
      </View>
    </ChoiceScreen>
  );
}

const styles = StyleSheet.create({
  list: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 420,
    gap: spacing.sm,
  },
  row: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: 'transparent',
    backgroundColor: colors.surface,
  },
  mine: {
    borderColor: colors.text,
  },
  rank: {
    minWidth: 16,
    color: colors.text,
    fontSize: 20,
    fontWeight: '900',
    textAlign: 'center',
  },
  who: {
    flex: 1,
  },
  name: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  note: {
    color: colors.textMuted,
    fontSize: 13,
  },
  score: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  link: {
    color: colors.textMuted,
    fontSize: 16,
    fontWeight: '600',
  },
});
