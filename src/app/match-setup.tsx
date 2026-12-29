import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { OptionGroup } from '@/components/option-group';
import { PrimaryButton } from '@/components/primary-button';
import { colors, spacing } from '@/constants/theme';
import {
  DEFAULT_MATCH,
  DURATION_OPTIONS,
  LEVEL_OPTIONS,
  toMatchParams,
} from '@/features/snake/match-options';

// Route "/match-setup": choose the time and level, then start.
export default function MatchSetupScreen() {
  const [durationMs, setDurationMs] = useState(DEFAULT_MATCH.durationMs);
  const [level, setLevel] = useState(DEFAULT_MATCH.level);

  const start = () =>
    router.push({ pathname: '/match', params: toMatchParams({ durationMs, level }) });
  const goToMenu = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <SafeAreaView style={styles.container}>
      <Pressable accessibilityRole="button" hitSlop={12} onPress={goToMenu} style={styles.back}>
        <Text style={styles.backLabel}>‹ Menu</Text>
      </Pressable>

      <View style={styles.main}>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
          <View style={styles.intro}>
            <Text style={styles.title}>You vs Computer</Text>
            <Text style={styles.muted}>
              Eat more than the computer before time runs out. Hit a wall or bite yourself and you
              lose. The snakes can cross each other.
            </Text>
          </View>
          <OptionGroup
            label="TIME"
            options={DURATION_OPTIONS}
            selected={durationMs}
            onSelect={setDurationMs}
          />
          <OptionGroup label="LEVEL" options={LEVEL_OPTIONS} selected={level} onSelect={setLevel} />
        </ScrollView>
        {/* Outside the scrolling part, so it is always in view on small screens. */}
        <PrimaryButton label="START" onPress={start} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing.md,
  },
  back: {
    alignSelf: 'flex-start',
    paddingVertical: spacing.md,
  },
  backLabel: {
    color: colors.textMuted,
    fontSize: 18,
    fontWeight: '600',
  },
  main: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
    paddingBottom: spacing.lg,
  },
  // As tall as its content, and scrolls only when there is less room than that.
  scroll: {
    flexGrow: 0,
    flexShrink: 1,
    alignSelf: 'stretch',
  },
  content: {
    alignItems: 'center',
    gap: spacing.lg,
  },
  intro: {
    alignItems: 'center',
    gap: spacing.sm,
    maxWidth: 420,
  },
  title: {
    color: colors.text,
    fontSize: 32,
    fontWeight: '900',
    textAlign: 'center',
  },
  muted: {
    color: colors.textMuted,
    fontSize: 16,
    textAlign: 'center',
  },
});
