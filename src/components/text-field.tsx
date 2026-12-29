import type { Ref } from 'react';
import { StyleSheet, Text, TextInput, type TextInputInstance, type TextInputProps, View } from 'react-native';

import { colors, radius, spacing } from '@/constants/theme';

type Props = Omit<TextInputProps, 'style'> & {
  label: string;
  /** Shown below the field when what was typed can't be used. */
  error?: string;
  /** Large, spaced-out letters for a code that is read aloud. */
  code?: boolean;
  ref?: Ref<TextInputInstance>;
};

export function TextField({ label, error, code = false, ref, ...input }: Props) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        ref={ref}
        accessibilityLabel={label}
        autoCorrect={false}
        placeholderTextColor={colors.textMuted}
        selectionColor={colors.snake}
        style={[styles.input, code && styles.code, !!error && styles.inputError]}
        {...input}
      />
      {!!error && (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    alignSelf: 'stretch',
    gap: spacing.sm,
  },
  label: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 2,
  },
  input: {
    minHeight: 52,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    color: colors.text,
    fontSize: 18,
    fontWeight: '600',
  },
  code: {
    letterSpacing: 4,
    textTransform: 'uppercase',
  },
  inputError: {
    borderColor: colors.food,
  },
  error: {
    color: colors.food,
    fontSize: 14,
    fontWeight: '600',
  },
});
