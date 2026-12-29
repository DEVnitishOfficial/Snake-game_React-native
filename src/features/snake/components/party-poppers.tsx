import { useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Platform,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';

import { COLOR_NAMES, SNAKE_COLORS } from '../skins';

const PIECES = 60;
const DURATION_MS = 3200;

/** How far into the animation a piece reaches its highest point (0 to 1). */
const PEAK = 0.35;

/** The moments the path is worked out for; Animated fills in the rest. */
const STEPS = Array.from({ length: 13 }, (_, i) => i / 12);

/**
 * Two party poppers in the bottom corners, bursting once. Purely decoration:
 * touches pass through, and it stays away if the user asked for less motion.
 */
export function PartyPoppers() {
  const { width, height } = useWindowDimensions();
  const [pieces] = useState(() => Array.from({ length: PIECES }, createPiece));
  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    let isActive = true;
    const burst = Animated.timing(progress, {
      toValue: 1,
      duration: DURATION_MS,
      easing: Easing.linear,
      // Runs off the JavaScript thread on phones. Browsers don't have that.
      useNativeDriver: Platform.OS !== 'web',
    });
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((isReduced) => {
        if (isActive && !isReduced) burst.start();
      });
    return () => {
      isActive = false;
      burst.stop();
    };
  }, [progress]);

  const over = (values: number[]) =>
    progress.interpolate({ inputRange: STEPS, outputRange: values });
  const popperOpacity = progress.interpolate({
    inputRange: [0, 0.01, 0.6, 0.75],
    outputRange: [0, 1, 1, 0],
    extrapolate: 'clamp',
  });
  const popperScale = progress.interpolate({
    inputRange: [0, 0.04, 0.1],
    outputRange: [0.4, 1.3, 1],
    extrapolate: 'clamp',
  });

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      aria-hidden
      style={styles.screen}
    >
      {pieces.map(({ isLeft, reach, rise, spin, size, color }, index) => {
        const direction = isLeft ? 1 : -1;
        return (
          <Animated.View
            key={index}
            style={[
              styles.piece,
              isLeft ? styles.left : styles.right,
              {
                width: size,
                height: size * 1.6,
                backgroundColor: color,
                opacity: progress.interpolate({
                  inputRange: [0, 0.01, 0.8, 1],
                  outputRange: [0, 1, 1, 0],
                }),
                transform: [
                  // Shoots out fast, then air slows it down.
                  {
                    translateX: over(
                      STEPS.map((t) => direction * reach * width * (1 - Math.exp(-4 * t))),
                    ),
                  },
                  // Up and down again, like a thrown ball.
                  {
                    translateY: over(
                      STEPS.map((t) => rise * height * ((t / PEAK) ** 2 - 2 * (t / PEAK))),
                    ),
                  },
                  {
                    rotate: progress.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['0deg', `${spin}deg`],
                    }),
                  },
                ],
              },
            ]}
          />
        );
      })}
      <Animated.Text
        style={[
          styles.popper,
          styles.left,
          { opacity: popperOpacity, transform: [{ scale: popperScale }] },
        ]}
      >
        🎉
      </Animated.Text>
      <Animated.Text
        style={[
          styles.popper,
          styles.right,
          { opacity: popperOpacity, transform: [{ scaleX: -1 }, { scale: popperScale }] },
        ]}
      >
        🎉
      </Animated.Text>
    </View>
  );
}

function createPiece(_: unknown, index: number) {
  const between = (min: number, max: number) => min + Math.random() * (max - min);
  return {
    isLeft: index % 2 === 0,
    /** How far it flies, as a share of the screen's width and height. */
    reach: between(0.05, 0.85),
    rise: between(0.35, 0.9),
    spin: between(-1080, 1080),
    size: between(6, 11),
    color: SNAKE_COLORS[COLOR_NAMES[index % COLOR_NAMES.length]].base,
  };
}

const styles = StyleSheet.create({
  screen: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
  },
  piece: {
    position: 'absolute',
    bottom: 56,
    borderRadius: 2,
  },
  popper: {
    position: 'absolute',
    bottom: 24,
    fontSize: 48,
  },
  left: {
    left: 12,
  },
  right: {
    right: 12,
  },
});
