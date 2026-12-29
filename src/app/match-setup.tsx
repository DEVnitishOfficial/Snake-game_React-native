import { router } from 'expo-router';
import { useState } from 'react';

import { ChoiceScreen } from '@/components/choice-screen';
import { OptionGroup } from '@/components/option-group';
import { PrimaryButton } from '@/components/primary-button';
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
    <ChoiceScreen
      backLabel="Menu"
      onBack={goToMenu}
      title="You vs Computer"
      description="Eat more than the computer before time runs out. Hit a wall or bite yourself and you lose. The snakes can cross each other."
      footer={<PrimaryButton label="START" onPress={start} />}
    >
      <OptionGroup
        label="TIME"
        options={DURATION_OPTIONS}
        selected={durationMs}
        onSelect={setDurationMs}
      />
      <OptionGroup label="LEVEL" options={LEVEL_OPTIONS} selected={level} onSelect={setLevel} />
    </ChoiceScreen>
  );
}
