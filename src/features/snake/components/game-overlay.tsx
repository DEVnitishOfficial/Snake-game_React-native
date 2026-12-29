import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { PrimaryButton } from '@/components/primary-button';
import { colors, radius, spacing } from '@/constants/theme';

import type { GameStatus } from '../engine';

type Props = {
  status: GameStatus;
  /** Not much height (a phone held sideways): lay the card out in a row. */
  isShort: boolean;
  /** Shown before the start: what the player has to do. */
  hint: string;
  /** Shown at the end: the outcome, why it ended, and a highlight. */
  title: string;
  note?: string;
  /** A few words to the player, below the note. */
  message?: string;
  badge?: string;
  stats: { label: string; value: number }[];
  exitLabel: string;
  onResume: () => void;
  onPlayAgain: () => void;
  onExit: () => void;
};

const START_HINT = Platform.OS === 'web' ? 'Swipe or press an arrow key' : 'Swipe to start';

/** The message shown over the board for each game state. */
export function GameOverlay({
  status,
  isShort,
  hint,
  title,
  note,
  message,
  badge,
  stats,
  exitLabel,
  onResume,
  onPlayAgain,
  onExit,
}: Props) {
  if (status === 'playing') return null;

  if (status === 'ready') {
    return (
      <View style={[styles.overlay, styles.light]} pointerEvents="none">
        <Text style={styles.title}>{START_HINT}</Text>
        <Text style={styles.muted}>{hint}</Text>
      </View>
    );
  }

  if (status === 'paused') {
    return (
      <View style={styles.overlay}>
        <Text style={styles.title}>Paused</Text>
        <PrimaryButton label="RESUME" onPress={onResume} />
      </View>
    );
  }

  return (
    <View style={[styles.overlay, isShort && styles.row]}>
      <View style={styles.group}>
        <Text style={styles.title}>{title}</Text>
        {(note || message) && (
          <View>
            {note && <Text style={styles.muted}>{note}</Text>}
            {message && <Text style={styles.message}>{message}</Text>}
          </View>
        )}
        {badge && <Text style={styles.badge}>{badge}</Text>}

        <View style={styles.stats}>
          {stats.map(({ label, value }) => (
            <Stat key={label} label={label} value={value} />
          ))}
        </View>
      </View>

      <View style={styles.group}>
        <PrimaryButton label="PLAY AGAIN" onPress={onPlayAgain} />
        <Pressable accessibilityRole="button" hitSlop={12} onPress={onExit}>
          <Text style={styles.link}>{exitLabel}</Text>
        </Pressable>
      </View>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.muted}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm + spacing.xs,
    padding: spacing.md,
    backgroundColor: 'rgba(11, 18, 32, 0.82)',
  },
  light: {
    backgroundColor: 'rgba(11, 18, 32, 0.45)',
  },
  row: {
    flexDirection: 'row',
    gap: spacing.xl,
  },
  group: {
    alignItems: 'center',
    // Tight enough for the longest result to fit the smallest phone.
    gap: spacing.sm + spacing.xs,
  },
  title: {
    color: colors.text,
    fontSize: 32,
    fontWeight: '900',
    textAlign: 'center',
  },
  badge: {
    color: colors.background,
    backgroundColor: colors.snakeHead,
    fontWeight: '900',
    letterSpacing: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
  stats: {
    flexDirection: 'row',
    gap: spacing.xl,
  },
  stat: {
    alignItems: 'center',
  },
  statValue: {
    color: colors.text,
    fontSize: 36,
    fontWeight: '800',
  },
  muted: {
    color: colors.textMuted,
    textAlign: 'center',
  },
  message: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  link: {
    color: colors.textMuted,
    fontSize: 16,
    fontWeight: '600',
  },
});
