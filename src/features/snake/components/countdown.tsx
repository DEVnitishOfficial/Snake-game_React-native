import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing } from '@/constants/theme';

import { COUNTDOWN_MS } from '../constants';

/** 3, 2, 1 over the board. The server decides when the game really starts. */
export function Countdown({ hint }: { hint: string }) {
  const [seconds, setSeconds] = useState(COUNTDOWN_MS / 1000);

  useEffect(() => {
    const timer = setInterval(() => setSeconds((left) => Math.max(1, left - 1)), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <View style={styles.overlay} pointerEvents="none">
      <Text style={styles.number}>{seconds}</Text>
      <Text style={styles.hint}>{hint}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  // Light, so everyone can already find their snake.
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: 'rgba(11, 18, 32, 0.45)',
  },
  number: {
    color: colors.text,
    fontSize: 72,
    fontWeight: '900',
  },
  hint: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
});
