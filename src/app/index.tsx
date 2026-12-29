import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/primary-button';
import { colors, SHORT_SCREEN, spacing } from '@/constants/theme';
import { SnakePreview } from '@/features/snake/components/snake-preview';
import { getBestScore, getSkin } from '@/features/snake/storage';

// Route "/" (the first screen). Like Next.js app/page.tsx.
export default function HomeScreen() {
  const isShort = useWindowDimensions().height < SHORT_SCREEN;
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

  return (
    <SafeAreaView style={[styles.container, isShort && styles.row]}>
      <View style={styles.hero}>
        <View style={styles.logo}>
          <SnakePreview skin={skin} length={6} cellSize={SEGMENT} />
          <View style={styles.food} />
        </View>
        <View style={styles.titleBlock}>
          <Text style={styles.title}>SNAKE</Text>
          <Text style={[styles.title, styles.titleAccent]}>RUSH</Text>
        </View>
        <Text style={styles.tagline}>Eat. Grow. Don&apos;t bite yourself.</Text>
      </View>

      <View style={styles.actions}>
        <PrimaryButton label="PLAY" onPress={() => router.push('/game')} />
        <PrimaryButton
          label="VS COMPUTER"
          onPress={() => router.push('/match-setup')}
          secondary
        />
        <PrimaryButton label="MY SNAKE" onPress={() => router.push('/my-snake')} secondary />
        {best > 0 && <Text style={styles.best}>Best score: {best}</Text>}
      </View>
    </SafeAreaView>
  );
}

const SEGMENT = 24;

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
  best: {
    color: colors.textMuted,
    fontSize: 16,
    fontWeight: '600',
  },
});
