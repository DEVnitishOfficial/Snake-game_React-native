import { View } from 'react-native';

import type { Skin } from '../skins';
import { SnakeBody } from './snake-body';

type Props = { skin: Skin; length: number; cellSize: number };

/** A straight, still snake facing right, for menus. */
export function SnakePreview({ skin, length, cellSize }: Props) {
  const points = Array.from({ length }, (_, i) => ({ x: length - 1 - i, y: 0 }));
  return (
    <View style={{ width: length * cellSize, height: cellSize }}>
      <SnakeBody points={points} skin={skin} cellSize={cellSize} />
    </View>
  );
}
