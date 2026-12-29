import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/primary-button';
import { colors, SHORT_SCREEN, spacing } from '@/constants/theme';
import { SnakePreview } from '@/features/snake/components/snake-preview';
import { ROOMS_URL } from '@/features/snake/rooms-url';
import { getBestScore, getSkin } from '@/features/snake/storage';

// Route "/" (the first screen). Like Next.js app/page.tsx.
export default function HomeScreen() {
  const { height } = useWindowDimensions();
  const isShort = height < SHORT_SCREEN;
  const isCompact = height < COMPACT_SCREEN;
  const [best, setBest] = useState(getBestScore);
  const [skin, setSkin] = useState(getSkin);

  // Re-read what other screens may have changed every time this one comes
  // back into view.
  useFocusEffect(
    useCallback(() => {
      setBest(getBestScore());
      setSkin(getSkin());
    }, []),
  );

  const bestText = best > 0 ? `Best score: ${best}` : null;

  return (
    <SafeAreaView style={[styles.container, isShort && styles.row]}>
      <View style={styles.hero}>
        <View style={styles.logo}>
          <SnakePreview skin={skin} length={6} cellSize={SEGMENT} />
          <View style={styles.food} />
        </View>
        <View style={styles.titleBlock}>
          <Text style={[styles.title, isCompact && styles.titleCompact]}>SNAKE</Text>
          <Text style={[styles.title, isCompact && styles.titleCompact, styles.titleAccent]}>RUSH</Text>
        </View>
        {/* Small screens have room for only one of the two lines. */}
        <Text style={styles.tagline}>
          {(isCompact && bestText) || "Eat. Grow. Don't bite yourself."}
        </Text>
      </View>

      <View style={[styles.actions, isCompact && styles.actionsCompact]}>
        <PrimaryButton label="PLAY" onPress={() => router.push('/game')} />
        <PrimaryButton
          label="VS COMPUTER"
          onPress={() => router.push('/match-setup')}
          secondary
        />
        {ROOMS_URL && (
          <PrimaryButton
            label="WITH FRIENDS"
            onPress={() => router.push('/friends')}
            secondary
          />
        )}
        <PrimaryButton label="MY SNAKE" onPress={() => router.push('/my-snake')} secondary />
        {!isCompact && bestText && <Text style={styles.best}>{bestText}</Text>}
      </View>
    </SafeAreaView>
  );
}

const SEGMENT = 24;

/** Below this height, four buttons and the title need to move closer together. */
const COMPACT_SCREEN = 640;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-evenly',
    padding: spacing.lg,
  },
  row: {
    flexDirection: 'row',
  },
  hero: {
    alignItems: 'center',
    gap: spacing.md,
  },
  logo: {
    flexDirection: 'row',
    gap: SEGMENT,
    marginBottom: spacing.sm,
  },
  food: {
    width: SEGMENT,
    height: SEGMENT,
    backgroundColor: colors.food,
    borderRadius: SEGMENT / 2,
  },
  title: {
    color: colors.text,
    fontSize: 56,
    fontWeight: '900',
    letterSpacing: 8,
  },
  titleCompact: {
    fontSize: 44,
  },
  titleBlock: {
    alignItems: 'center',
  },
  titleAccent: {
    color: colors.snake,
    marginTop: -spacing.sm,
  },
  tagline: {
    color: colors.textMuted,
    fontSize: 16,
  },
  actions: {
    alignItems: 'center',
    gap: spacing.md,
  },
  actionsCompact: {
    gap: spacing.sm,
  },
  best: {
    color: colors.textMuted,
    fontSize: 16,
    fontWeight: '600',
  },
});
