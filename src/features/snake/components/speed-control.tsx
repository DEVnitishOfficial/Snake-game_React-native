import { useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '@/constants/theme';

import { MAX_SPEED } from '../match-options';

type Props = {
  /** From 1 (slowest) to MAX_SPEED. */
  speed: number;
  onChange: (step: 1 | -1) => void;
};

/** − and + buttons for the snake's speed, usable in the middle of a match. */
export function SpeedControl({ speed, onChange }: Props) {
  return (
    <View style={styles.row}>
      <StepButton
        sign="−"
        label={speed === 1 ? 'Slower, already the slowest' : 'Slower'}
        atLimit={speed === 1}
        onStep={() => onChange(-1)}
      />
      <Text accessibilityLiveRegion="polite" style={styles.speed}>
        Speed {speed}
      </Text>
      <StepButton
        sign="+"
        label={speed === MAX_SPEED ? 'Faster, already the fastest' : 'Faster'}
        atLimit={speed === MAX_SPEED}
        onStep={() => onChange(1)}
      />
    </View>
  );
}

type StepButtonProps = { sign: string; label: string; atLimit: boolean; onStep: () => void };

// At the limit it only looks disabled: a truly disabled button would let quick
// extra taps zoom the page in a phone's browser.
function StepButton({ sign, label, atLimit, onStep }: StepButtonProps) {
  // React on touch-down: it feels instant, and Chrome can drop a tap made right
  // after a swipe. Screen readers send only onPress, so that must work too.
  const steppedOnTouch = useRef(false);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPressIn={() => {
        steppedOnTouch.current = true;
        onStep();
      }}
      onPress={() => {
        if (!steppedOnTouch.current) onStep();
        steppedOnTouch.current = false;
      }}
      style={({ pressed }) => [
        styles.button,
        pressed && styles.pressed,
        atLimit && styles.atLimit,
      ]}
    >
      <Text style={styles.sign}>{sign}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  speed: {
    // Wide enough for every speed, so the buttons never move under a thumb.
    minWidth: 76,
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
  button: {
    width: 56,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pressed: {
    borderColor: colors.snake,
  },
  atLimit: {
    opacity: 0.35,
  },
  sign: {
    color: colors.text,
    fontSize: 24,
    fontWeight: '700',
    lineHeight: 28,
  },
});
