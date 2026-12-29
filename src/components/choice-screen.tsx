import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/primary-button';
import { colors, spacing } from '@/constants/theme';

type Props = {
  backLabel: string;
  onBack: () => void;
  title: string;
  description?: string;
  actionLabel: string;
  onAction: () => void;
  /** The choices. They scroll if they don't fit. */
  children: ReactNode;
};

/** The frame of every screen where the user picks options and then moves on. */
export function ChoiceScreen({
  backLabel,
  onBack,
  title,
  description,
  actionLabel,
  onAction,
  children,
}: Props) {
  return (
    <SafeAreaView style={styles.container}>
      <Pressable accessibilityRole="button" hitSlop={12} onPress={onBack} style={styles.back}>
        <Text style={styles.backLabel}>‹ {backLabel}</Text>
      </Pressable>

      <View style={styles.main}>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
          <View style={styles.intro}>
            <Text style={styles.title}>{title}</Text>
            {description && <Text style={styles.description}>{description}</Text>}
          </View>
          {children}
        </ScrollView>
        {/* Outside the scrolling part, so it is always in view on small screens. */}
        <PrimaryButton label={actionLabel} onPress={onAction} />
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
  description: {
    color: colors.textMuted,
    fontSize: 16,
    textAlign: 'center',
  },
});
