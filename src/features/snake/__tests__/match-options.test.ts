import { DIFFICULTIES, MATCH_SPEEDS_MS } from '../constants';
import {
  DEFAULT_MATCH,
  DURATION_OPTIONS,
  formatClock,
  MAX_SPEED,
  parseMatchParams,
  speedNumber,
  stepSpeed,
  toMatchParams,
} from '../match-options';

it('labels every match length', () => {
  expect(DURATION_OPTIONS.map(({ label }) => label)).toEqual([
    '30 sec',
    '1 min',
    '5 min',
    '10 min',
    '20 min',
    '30 min',
    '60 min',
  ]);
});

it('survives a trip through the URL', () => {
  for (const { value: durationMs } of DURATION_OPTIONS) {
    const settings = { durationMs, level: 'hard' } as const;
    expect(parseMatchParams(toMatchParams(settings))).toEqual(settings);
  }
});

it.each([{}, { seconds: '0', level: 'toString' }, { seconds: ['30'], level: ['easy'] }])(
  'falls back to the defaults for %j',
  (params) => expect(parseMatchParams(params)).toEqual(DEFAULT_MATCH),
);

it('steps through every speed and stops at both ends', () => {
  const climb = (step: 1 | -1, start: number) => {
    const seen = [start];
    for (let i = 0; i < MAX_SPEED; i++) seen.push(stepSpeed(seen[i], step));
    return seen.map(speedNumber);
  };
  expect(climb(1, MATCH_SPEEDS_MS[0])).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 9]);
  expect(climb(-1, MATCH_SPEEDS_MS[8])).toEqual([9, 8, 7, 6, 5, 4, 3, 2, 1, 1]);
});

it('lets the user match every computer speed', () => {
  const speeds = Object.values(DIFFICULTIES).map(({ tickMs }) => speedNumber(tickMs));
  expect(speeds).toEqual([3, 5, 7]);
});

it('shows the clock rounded up', () => {
  expect([3_600_000, 61_000, 59_001, 1, 0].map(formatClock)).toEqual([
    '60:00',
    '1:01',
    '1:00',
    '0:01',
    '0:00',
  ]);
});
