import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '@/constants/theme';

import type { RoomMember } from '../group-protocol';
import { SnakePreview } from './snake-preview';

type Props = { members: RoomMember[]; myId: string | null; hostId: string };

/** Who is in the room, with their snake. */
export function MemberList({ members, myId, hostId }: Props) {
  return (
    <View style={styles.list}>
      {members.map(({ id, name, skin, away }) => {
        const tags = [id === myId && 'You', id === hostId && 'Host', away && 'Reconnecting…'];
        return (
          <View key={id} style={[styles.row, away && styles.away]}>
            <SnakePreview skin={skin} length={4} cellSize={14} />
            <Text numberOfLines={1} style={styles.name}>
              {name}
            </Text>
            <Text style={styles.tags}>{tags.filter(Boolean).join(' · ')}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    alignSelf: 'stretch',
    gap: spacing.sm,
  },
  row: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  away: {
    opacity: 0.5,
  },
  name: {
    flex: 1,
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  tags: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '600',
  },
});
