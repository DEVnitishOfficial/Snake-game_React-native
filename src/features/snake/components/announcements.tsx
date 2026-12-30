import { useEffect, useEffectEvent, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { colors, radius, spacing } from '@/constants/theme';

import type { GroupEvent } from '../group-engine';
import { describeOuts } from '../group-options';
import type { RoomMember } from '../group-protocol';

type Props = {
  members: RoomMember[];
  myId: string | null;
  subscribeEvents: (listener: (events: GroupEvent[]) => void) => () => void;
  /** Shown while there is no news. */
  idleText?: string;
};

const SHOW_MS = 3500;
/** Shorter while other news is waiting. */
const SHOW_BRIEFLY_MS = 1500;
/** From this height, two lines fit above the board. Otherwise one. */
const TALL_SCREEN = 800;

/** "Ravi bit their own tail", for everyone to see, for a few seconds. */
export function Announcements({ members, myId, subscribeEvents, idleText }: Props) {
  const maxLines = useWindowDimensions().height < TALL_SCREEN ? 1 : 2;
  const [lines, setLines] = useState<{ id: number; text: string }[]>([]);

  const announce = useEffectEvent((events: GroupEvent[]) => {
    const texts = describeOuts(events, members, myId);
    if (texts.length === 0) return;
    setLines((current) => {
      const lastId = current.at(-1)?.id ?? 0;
      const added = texts.map((text, i) => ({ id: lastId + 1 + i, text }));
      return [...current, ...added];
    });
  });
  useEffect(() => subscribeEvents((events) => announce(events)), [subscribeEvents]);

  // One line goes at a time, the oldest first.
  const oldestId = lines[0]?.id;
  const showMs = lines.length > maxLines ? SHOW_BRIEFLY_MS : SHOW_MS;
  useEffect(() => {
    if (oldestId === undefined) return;
    const timer = setTimeout(() => setLines((current) => current.slice(1)), showMs);
    return () => clearTimeout(timer);
  }, [oldestId, showMs]);

  return (
    <View accessibilityLiveRegion="polite" pointerEvents="none" style={styles.list}>
      {lines.slice(0, maxLines).map(({ id, text }) => (
        <Text key={id} numberOfLines={1} style={styles.line}>
          {text}
        </Text>
      ))}
      {lines.length === 0 && idleText && <Text style={styles.idle}>{idleText}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  // At the top of the play area, which is empty above the board on most screens.
  list: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    gap: spacing.xs,
  },
  line: {
    maxWidth: '100%',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
    overflow: 'hidden',
    backgroundColor: colors.text,
    color: colors.background,
    fontSize: 16,
    fontWeight: '800',
  },
  idle: {
    paddingVertical: spacing.xs,
    color: colors.textMuted,
    fontSize: 16,
    fontWeight: '600',
  },
});
