import type { ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { colors, radius, spacing } from '@/constants/theme';

import { GRID_SIZE } from '../constants';
import type { Point } from '../engine';
import type { Skin } from '../skins';
import { SnakeBody } from './snake-body';

export type BoardSnake = { points: Point[]; skin: Skin };

type Props = {
  /** Later snakes are drawn on top of earlier ones. */
  snakes: BoardSnake[];
  food: Point;
  /** Drawn on top of the board (e.g. the game-over card). */
  children?: ReactNode;
};

const BORDER = 1;

/** Draws the game. It only displays the state; it makes no decisions. */
export function Board({ snakes, food, children }: Props) {
  const { width, height } = useWindowDimensions();

  // Whole-pixel cells keep the snake crisp on every screen density.
  const maxSize = Math.min(width - spacing.md * 2, height * 0.6);
  const cellSize = Math.floor(maxSize / GRID_SIZE);
  const boardSize = cellSize * GRID_SIZE + BORDER * 2;

  return (
    <View style={[styles.board, { width: boardSize, height: boardSize }]}>
      <View
        style={[
          styles.food,
          {
            left: food.x * cellSize + 1,
            top: food.y * cellSize + 1,
            width: cellSize - 2,
            height: cellSize - 2,
            borderRadius: cellSize / 2,
          },
        ]}
      />
      {snakes.map(({ points, skin }, index) => (
        <SnakeBody key={index} points={points} skin={skin} cellSize={cellSize} />
      ))}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  food: {
    position: 'absolute',
    backgroundColor: colors.food,
  },
  board: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: BORDER,
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
});
