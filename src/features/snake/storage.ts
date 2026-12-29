import { kvStore } from './kv-store';
import { parseSkin, type Skin } from './skins';

// Everything the game saves on the device lives here, so it survives
// closing the app. Like a tiny database layer:
// screens ask this file for data and never talk to storage directly.

const KEYS = {
  bestScore: 'snake.bestScore',
  muted: 'snake.muted',
  snakeKind: 'snake.kind',
  snakeColor: 'snake.color',
} as const;

export function getBestScore(): number {
  const saved = Number(kvStore.getItemSync(KEYS.bestScore));
  return Number.isFinite(saved) && saved > 0 ? saved : 0;
}

export function saveBestScore(score: number): void {
  save(KEYS.bestScore, String(score));
}

export function getMuted(): boolean {
  return kvStore.getItemSync(KEYS.muted) === 'true';
}

export function saveMuted(muted: boolean): void {
  save(KEYS.muted, String(muted));
}

export function getSkin(): Skin {
  return parseSkin(kvStore.getItemSync(KEYS.snakeKind), kvStore.getItemSync(KEYS.snakeColor));
}

export function saveSkin({ kind, color }: Skin): void {
  save(KEYS.snakeKind, kind);
  save(KEYS.snakeColor, color);
}

function save(key: string, value: string): void {
  kvStore.setItem(key, value).catch((error) => {
    console.warn(`Could not save ${key}`, error);
  });
}
