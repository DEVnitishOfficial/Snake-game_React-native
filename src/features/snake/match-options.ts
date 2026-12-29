// What a player can choose before a match, and how it is shown and passed on.

import {
  DIFFICULTIES,
  type Difficulty,
  MATCH_DURATIONS_MS,
  MATCH_SPEEDS_MS,
} from './constants';

export type MatchSettings = { durationMs: number; level: Difficulty };

export const DEFAULT_MATCH: MatchSettings = { durationMs: 60_000, level: 'easy' };

export const LEVEL_LABELS: Record<Difficulty, string> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
};

export const LEVEL_OPTIONS = (Object.keys(DIFFICULTIES) as Difficulty[]).map((value) => ({
  value,
  label: LEVEL_LABELS[value],
}));

export const DURATION_OPTIONS = MATCH_DURATIONS_MS.map((value) => ({
  value,
  label: value < 60_000 ? `${value / 1000} sec` : `${value / 60_000} min`,
}));

/** The settings as URL parameters, so a match has its own link: /match?seconds=60&level=easy */
export function toMatchParams({ durationMs, level }: MatchSettings) {
  return { seconds: String(durationMs / 1000), level };
}

/** Reads them back. Anyone can edit a URL, so unknown values become the defaults. */
export function parseMatchParams(params: { seconds?: unknown; level?: unknown }): MatchSettings {
  const durationMs = MATCH_DURATIONS_MS.find((ms) => String(ms / 1000) === params.seconds);
  const level = LEVEL_OPTIONS.find(({ value }) => value === params.level)?.value;
  return {
    durationMs: durationMs ?? DEFAULT_MATCH.durationMs,
    level: level ?? DEFAULT_MATCH.level,
  };
}

export const MAX_SPEED = MATCH_SPEEDS_MS.length;

/** The speed as players see it: 1 (slowest) to MAX_SPEED. */
export function speedNumber(tickMs: number): number {
  return MATCH_SPEEDS_MS.findIndex((ms) => ms === tickMs) + 1;
}

/** One speed faster (1) or slower (-1), stopping at either end. */
export function stepSpeed(tickMs: number, step: 1 | -1): number {
  const next = Math.min(Math.max(speedNumber(tickMs) + step, 1), MAX_SPEED);
  return MATCH_SPEEDS_MS[next - 1];
}

/** 61000 -> "1:01". Rounds up, so the clock shows 0:00 only when time is up. */
export function formatClock(ms: number): string {
  const seconds = Math.ceil(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
