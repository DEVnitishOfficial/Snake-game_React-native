import { router } from 'expo-router';
import { useState } from 'react';
import { useWindowDimensions } from 'react-native';

import { ChoiceScreen } from '@/components/choice-screen';
import { PrimaryButton } from '@/components/primary-button';
import { SHORT_SCREEN } from '@/constants/theme';
import { SkinPicker } from '@/features/snake/components/skin-picker';
import type { Skin } from '@/features/snake/skins';
import { getSkin, saveSkin } from '@/features/snake/storage';

// Route "/my-snake": choose the snake and color for both game modes.
export default function MySnakeScreen() {
  const isShort = useWindowDimensions().height < SHORT_SCREEN;
  const [skin, setSkin] = useState(getSkin);

  const goToMenu = () => (router.canGoBack() ? router.back() : router.replace('/'));
  // Saved on every tap, so leaving in any way keeps the choice.
  const choose = (next: Skin) => {
    setSkin(next);
    saveSkin(next);
  };

  return (
    <ChoiceScreen
      backLabel="Menu"
      onBack={goToMenu}
      title="My snake"
      // Left out on short screens, so the snakes peek out below the colors.
      description={isShort ? undefined : 'Pick your favorite. They all play the same.'}
      footer={<PrimaryButton label="DONE" onPress={goToMenu} />}
    >
      <SkinPicker skin={skin} onChange={choose} />
    </ChoiceScreen>
  );
}
