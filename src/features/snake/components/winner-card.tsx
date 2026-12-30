import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Platform, StyleSheet, Text, View } from 'react-native';

import { colors, spacing } from '@/constants/theme';

type Props = { title: string; message: string; isWinner: boolean };

/** Over the board the moment a group game ends. The trophy jumps in for the winner. */
export function WinnerCard({ title, message, isWinner }: Props) {
  const [scale] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (!isWinner) return;
    let isActive = true;
    const jump = Animated.sequence([
      Animated.timing(scale, { toValue: 0.2, duration: 0, useNativeDriver: USE_NATIVE }),
      Animated.spring(scale, { toValue: 1, friction: 3, tension: 60, useNativeDriver: USE_NATIVE }),
    ]);
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((isReduced) => {
        if (isActive && !isReduced) jump.start();
      });
    return () => {
      isActive = false;
      jump.stop();
    };
  }, [isWinner, scale]);

  return (
    <View accessibilityLiveRegion="assertive" pointerEvents="none" style={styles.overlay}>
      {isWinner && (
        <Animated.Text style={[styles.trophy, { transform: [{ scale }] }]}>🏆</Animated.Text>
      )}
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
    </View>
  );
}

/** Browsers don't have a separate thread for animations. */
const USE_NATIVE = Platform.OS !== 'web';

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    backgroundColor: 'rgba(11, 18, 32, 0.7)',
  },
  trophy: {
    fontSize: 72,
  },
  title: {
    color: colors.text,
    fontSize: 32,
    fontWeight: '900',
    textAlign: 'center',
  },
  message: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
});
