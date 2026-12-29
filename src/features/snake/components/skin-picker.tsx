import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '@/constants/theme';

import { COLOR_NAMES, type Skin, SNAKE_COLORS, SNAKE_KINDS, SNAKES } from '../skins';
import { SnakePreview } from './snake-preview';

type Props = { skin: Skin; onChange: (skin: Skin) => void };

/** Color first: every snake below is then shown in that color. */
export function SkinPicker({ skin, onChange }: Props) {
  return (
    <>
      <View accessibilityRole="radiogroup" accessibilityLabel="Color" style={styles.options}>
        {COLOR_NAMES.map((color) => (
          <Pressable
            key={color}
            accessibilityRole="radio"
            accessibilityLabel={SNAKE_COLORS[color].label}
            aria-checked={color === skin.color}
            onPress={() => onChange({ ...skin, color })}
            style={({ pressed }) => [
              styles.swatch,
              color === skin.color && styles.selected,
              pressed && styles.pressed,
            ]}
          >
            <View style={[styles.swatchFill, { backgroundColor: SNAKE_COLORS[color].base }]} />
          </Pressable>
        ))}
      </View>

      <View accessibilityRole="radiogroup" accessibilityLabel="Snake" style={styles.options}>
        {SNAKE_KINDS.map((kind) => (
          <Pressable
            key={kind}
            accessibilityRole="radio"
            accessibilityLabel={SNAKES[kind].label}
            aria-checked={kind === skin.kind}
            onPress={() => onChange({ ...skin, kind })}
            style={({ pressed }) => [
              styles.card,
              kind === skin.kind && styles.selected,
              pressed && styles.pressed,
            ]}
          >
            <SnakePreview skin={{ kind, color: skin.color }} length={6} cellSize={15} />
            <Text style={[styles.name, kind === skin.kind && styles.selectedName]}>
              {SNAKES[kind].label}
            </Text>
          </Pressable>
        ))}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm,
    maxWidth: 600,
  },
  swatch: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  swatchFill: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  card: {
    width: 112,
    alignItems: 'center',
    gap: spacing.sm + spacing.xs,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  selected: {
    borderColor: colors.text,
  },
  pressed: {
    opacity: 0.7,
  },
  name: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '600',
  },
  selectedName: {
    color: colors.text,
  },
});
