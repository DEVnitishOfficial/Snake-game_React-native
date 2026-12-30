import { memo } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';

import { colors, radius } from '@/constants/theme';

import type { Point } from '../engine';
import { type Segment, segmentAt, type Skin, SNAKE_COLORS, SNAKES } from '../skins';

type Props = { points: Point[]; skin: Skin; cellSize: number };

const GAP = 1;

/**
 * One snake in its colors and pattern. Used by the board and the menus, so a
 * snake looks the same everywhere. Memo: in a match only one snake moves at a
 * time, and the other doesn't need redrawing.
 */
export const SnakeBody = memo(function SnakeBody({ points, skin, cellSize }: Props) {
  const shades = SNAKE_COLORS[skin.color];
  const look = SNAKES[skin.kind];
  const feature = 'feature' in look ? look.feature : undefined;

  return points.map((point, index) => {
    const isHead = index === 0;
    const { shade, mark } = segmentAt(skin.kind, isHead ? 1 : index);
    const angle = isHead ? angleTo(points[1], point) : angleTo(point, points[index - 1]);
    const isRattle = feature === 'rattle' && index === points.length - 1;
    const isHood = feature === 'hood' && index === 1;

    return (
      <View
        key={index}
        style={[
          styles.cell,
          {
            left: point.x * cellSize + GAP,
            top: point.y * cellSize + GAP,
            width: cellSize - GAP * 2,
            height: cellSize - GAP * 2,
            backgroundColor: isHead ? shades.head : isRattle ? shades.light : shades[shade],
            // Everything is drawn facing right, then turned.
            transform: [{ rotate: `${angle}deg` }],
          },
          isRattle && styles.rattle,
          isHood && styles.hood,
          isHood && { transform: [{ rotate: `${angle}deg` }, { scaleY: 1.5 }] },
        ]}
      >
        {isHead && <Face hornColor={feature === 'horns' ? shades.light : undefined} />}
        {!isHead && !isRattle && !isHood && mark && (
          <Marking shape={mark.shape} color={shades[mark.shade]} />
        )}
      </View>
    );
  });
});

type Shape = NonNullable<Segment['mark']>['shape'];

// Memo on both: cells move all the time, but what is on them stays the same.
// With 8 snakes on the board, that is noticeably smoother on slow phones.
const Marking = memo(function Marking({ shape, color }: { shape: Shape; color: string }) {
  return <View style={[MARKS[shape], { backgroundColor: color }]} />;
});

const Face = memo(function Face({ hornColor }: { hornColor?: string }) {
  return (
    <>
      {hornColor && <View style={[styles.horn, styles.top, { backgroundColor: hornColor }]} />}
      {hornColor && <View style={[styles.horn, styles.bottom, { backgroundColor: hornColor }]} />}
      <View style={[styles.eye, styles.eyeTop]} />
      <View style={[styles.eye, styles.eyeBottom]} />
    </>
  );
});

/** The direction from one cell to the next, in degrees: 0 = right, 90 = down. */
function angleTo(from: Point | undefined, to: Point): number {
  if (!from) return 0;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  // Cells far apart are neighbors across the board's edge, so the way is reversed.
  const isAcross = Math.abs(dx + dy) > 1;
  if (dx !== 0) return dx > 0 !== isAcross ? 0 : 180;
  return dy > 0 !== isAcross ? 90 : 270;
}

const mark = (style: ViewStyle): ViewStyle => ({ position: 'absolute', ...style });

// In percent, so patterns fit any cell size.
const MARKS: Record<Shape, ViewStyle> = {
  dot: mark({ left: '25%', top: '25%', width: '50%', height: '50%', borderRadius: 99 }),
  square: mark({ left: '15%', top: '15%', width: '70%', height: '70%', borderRadius: 2 }),
  diamond: mark({
    left: '25%',
    top: '25%',
    width: '50%',
    height: '50%',
    transform: [{ rotate: '45deg' }],
  }),
  stripe: mark({ left: 0, top: '35%', width: '100%', height: '30%' }),
  leftSpot: mark({ left: 0, top: 0, width: '100%', height: '50%' }),
  rightSpot: mark({ left: 0, bottom: 0, width: '100%', height: '50%' }),
};

const styles = StyleSheet.create({
  cell: {
    position: 'absolute',
    borderRadius: radius.sm / 2,
  },
  hood: {
    borderRadius: radius.sm,
  },
  rattle: {
    borderRadius: 99,
  },
  eye: {
    position: 'absolute',
    right: '20%',
    width: '24%',
    height: '24%',
    borderRadius: 99,
    backgroundColor: colors.background,
  },
  eyeTop: {
    top: '16%',
  },
  eyeBottom: {
    bottom: '16%',
  },
  horn: {
    position: 'absolute',
    left: '10%',
    width: '40%',
    height: '30%',
    borderRadius: 1,
  },
  top: {
    top: '-15%',
  },
  bottom: {
    bottom: '-15%',
  },
});
