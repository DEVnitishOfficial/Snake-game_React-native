import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { IconButton } from '@/components/icon-button';
import { colors, spacing } from '@/constants/theme';

const ICONS = {
  soundOn: { ios: 'speaker.wave.2.fill', android: 'volume_up', web: 'volume_up' },
  soundOff: { ios: 'speaker.slash.fill', android: 'volume_off', web: 'volume_off' },
  pause: { ios: 'pause.fill', android: 'pause', web: 'pause' },
} as const;

type Props = {
  backLabel: string;
  onBack: () => void;
  /** The big text in the middle, such as the score. */
  title: string | number;
  /** The small line below it. */
  subtitle: ReactNode;
  muted: boolean;
  onToggleMute: () => void;
  /** Left out in games that can't be paused. */
  canPause?: boolean;
  onPause?: () => void;
};

/** The top bar of every game mode. */
export function GameHeader({
  backLabel,
  onBack,
  title,
  subtitle,
  muted,
  onToggleMute,
  canPause = false,
  onPause,
}: Props) {
  return (
    <View style={styles.header}>
      <View style={styles.side}>
        <Pressable accessibilityRole="button" hitSlop={12} onPress={onBack}>
          <Text style={styles.back}>‹ {backLabel}</Text>
        </Pressable>
      </View>

      <View style={styles.center}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>

      <View style={[styles.side, styles.sideRight]}>
        <IconButton
          icon={muted ? ICONS.soundOff : ICONS.soundOn}
          label={muted ? 'Turn sound on' : 'Mute sound'}
          onPress={onToggleMute}
        />
        {onPause && (
          <IconButton
            icon={ICONS.pause}
            label="Pause"
            onPress={onPause}
            // Pause on touch-down: Chrome can drop a tap made right after a swipe.
            onPressIn={onPause}
            hidden={!canPause}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  // Equal-width sides keep the middle perfectly centered.
  side: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  sideRight: {
    justifyContent: 'flex-end',
    gap: spacing.lg,
  },
  back: {
    color: colors.textMuted,
    fontSize: 18,
    fontWeight: '600',
  },
  center: {
    alignItems: 'center',
  },
  title: {
    color: colors.text,
    fontSize: 28,
    fontWeight: '900',
    // Digits of equal width stop a running clock from wobbling.
    fontVariant: ['tabular-nums'],
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 12,
    letterSpacing: 2,
  },
});
