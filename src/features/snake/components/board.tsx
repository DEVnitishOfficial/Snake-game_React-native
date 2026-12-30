import type { ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { colors, radius, spacing } from '@/constants/theme';

import { GRID_SIZE } from '../constants';
import type { Point } from '../engine';
import type { Skin } from '../skins';
import { SnakeBody } from './snake-body';

export type BoardSnake = {
  points: Point[];
  skin: Skin;
  /** Circles the head, to find your own snake among many. */
  isMarked?: boolean;
};

type Props = {
  /** Later snakes are drawn on top of earlier ones. */
  snakes: BoardSnake[];
  foods: Point[];
  /** Drawn on top of the board (e.g. the game-over card). */
  children?: ReactNode;
};

const BORDER = 1;
/** How far the marker stands out around the head. */
const MARKER_GAP = 3;

/** Draws the game. It only displays the state; it makes no decisions. */
export function Board({ snakes, foods, children }: Props) {
  const { width, height } = useWindowDimensions();

  // Whole-pixel cells keep the snake crisp on every screen density.
  const maxSize = Math.min(width - spacing.md * 2, height * 0.6);
  const cellSize = Math.floor(maxSize / GRID_SIZE);
  const boardSize = cellSize * GRID_SIZE + BORDER * 2;

  return (
    <View style={[styles.board, { width: boardSize, height: boardSize }]}>
      {foods.map((food, index) => (
        <View
          key={index}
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
      ))}
      {snakes.map(({ points, skin }, index) => (
        <SnakeBody key={index} points={points} skin={skin} cellSize={cellSize} />
      ))}
      {snakes.map(
        ({ points: [head], isMarked }, index) =>
          isMarked && (
            <View
              key={index}
              style={[
                styles.marker,
                {
                  left: head.x * cellSize - MARKER_GAP,
                  top: head.y * cellSize - MARKER_GAP,
                  width: cellSize + MARKER_GAP * 2,
                  height: cellSize + MARKER_GAP * 2,
                },
              ]}
            />
          ),
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  food: {
    position: 'absolute',
    backgroundColor: colors.food,
  },
  marker: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: colors.text,
    borderRadius: 99,
  },
  board: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: BORDER,
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
});
