import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '@/constants/theme';

import type { PackedGame, RoomMember } from '../group-protocol';
import { DEFAULT_SKIN, SNAKE_COLORS } from '../skins';

type Props = {
  players: PackedGame['players'];
  members: RoomMember[];
  myId: string | null;
  /** One below the other, for next to the board. Otherwise in two columns. */
  isColumn: boolean;
};

/** Everyone's color, name and score. Players who are out are crossed out. */
export function Scoreboard({ players, members, myId, isColumn }: Props) {
  return (
    <View style={[styles.board, isColumn && styles.column]}>
      {players.map(({ id, score, out, away }) => {
        const member = members.find((other) => other.id === id);
        const { head } = SNAKE_COLORS[(member?.skin ?? DEFAULT_SKIN).color];
        const state = out ? ', out' : away ? ', reconnecting' : '';
        return (
          <View
            key={id}
            accessible
            accessibilityLabel={`${member?.name}: ${score}${state}`}
            style={[
              styles.row,
              isColumn && styles.rowInColumn,
              id === myId && styles.mine,
              (out || away) && styles.faded,
            ]}
          >
            <View style={[styles.dot, { backgroundColor: head }]} />
            <Text numberOfLines={1} style={[styles.name, out && styles.out]}>
              {member?.name}
            </Text>
            <Text style={styles.score}>{score}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  board: {
    alignSelf: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.xs,
    width: '100%',
    maxWidth: 480,
  },
  column: {
    alignSelf: 'auto',
    flexDirection: 'column',
    flexWrap: 'nowrap',
    width: 180,
  },
  row: {
    // Two in a row, minus half the gap between them.
    width: '49%',
    height: 28,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: 'transparent',
    backgroundColor: colors.surface,
  },
  rowInColumn: {
    width: '100%',
    height: 24,
  },
  mine: {
    borderColor: colors.text,
  },
  faded: {
    opacity: 0.45,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  name: {
    flex: 1,
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  out: {
    textDecorationLine: 'line-through',
  },
  score: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
});
