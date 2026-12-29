import {
  DEFAULT_MATCH,
  DURATION_OPTIONS,
  formatClock,
  parseMatchParams,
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

it('shows the clock rounded up', () => {
  expect([3_600_000, 61_000, 59_001, 1, 0].map(formatClock)).toEqual([
    '60:00',
    '1:01',
    '1:00',
    '0:01',
    '0:00',
  ]);
});
