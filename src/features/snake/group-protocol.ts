// The language the app and the room server speak: every message, both ways.
// Both sides import this file, so they can't disagree about its shape.

import {
  GRID_SIZE,
  GROUP_SPEEDS_MS,
  MATCH_DURATIONS_MS,
  MAX_NAME_LENGTH,
  ROOM_CODE_LENGTH,
} from './constants';
import { type Direction, DIRECTIONS, type Point } from './engine';
import {
  type GroupEvent,
  type GroupPlayer,
  type GroupState,
  groupWinners,
  rankGroup,
} from './group-engine';
import { parseSkin, type Skin } from './skins';

export type GroupSettings = { durationMs: number; tickMs: number };

export const DEFAULT_GROUP: GroupSettings = { durationMs: 5 * 60_000, tickMs: 180 };

/** From the app to the server. */
export type ClientMessage =
  /** Always first. With the key from an earlier welcome, a player gets their place back. */
  | { type: 'join'; name: string; skin: Skin; key?: string }
  /**
   * Host only: what to change for the next game. Only the changed part, because
   * the app may not have heard back yet about the change before it.
   */
  | ({ type: 'settings' } & Partial<GroupSettings>)
  /** Host only. */
  | { type: 'start' }
  | { type: 'turn'; direction: Direction }
  /** Sent every few seconds, so both sides notice a dead connection. */
  | { type: 'ping' }
  | { type: 'leave' };

export type RoomPhase = 'lobby' | 'countdown' | 'playing' | 'over';

export type RoomMember = {
  id: string;
  name: string;
  skin: Skin;
  away: boolean;
  /** Gone for good, but still listed until the next game so the ranking has their name. */
  left: boolean;
};

export type RoomView = {
  code: string;
  phase: RoomPhase;
  hostId: string;
  settings: GroupSettings;
  members: RoomMember[];
};

/** The game as sent on every tick, kept small: cells are numbers, not points. */
export type PackedGame = {
  players: (Pick<GroupPlayer, 'id' | 'score' | 'away' | 'out'> & { cells: number[] })[];
  foods: number[];
  remainingMs: number;
  /** Set only when the game is over. */
  result: { winners: string[]; ranking: { id: string; rank: number }[] } | null;
};

export type ErrorReason =
  | 'notFound'
  | 'full'
  /** A game is running. New players can join when it is over. */
  | 'started'
  | 'badName'
  /** Nobody did anything for a long time. */
  | 'closed'
  /** The same player connected again somewhere else. */
  | 'replaced';

/** From the server to the app. */
export type ServerMessage =
  /** Keep the key private: whoever has it can take this player's place. */
  | { type: 'welcome'; id: string; key: string }
  | { type: 'room'; room: RoomView }
  | { type: 'game'; game: PackedGame; events: GroupEvent[] }
  | { type: 'pong' }
  /** The server closes the connection right after. */
  | { type: 'error'; reason: ErrorReason };

/** Without I, L, O, 0 and 1, which are easy to mix up when read aloud. */
export const CODE_LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export function createRoomCode(random: () => number): string {
  const letter = () => CODE_LETTERS[Math.floor(random() * CODE_LETTERS.length)];
  return Array.from({ length: ROOM_CODE_LENGTH }, letter).join('');
}

/** Forgives small letters, spaces and dashes. Null if it can't be a code. */
export function parseRoomCode(text: string): string | null {
  const code = text.toUpperCase().replace(/[\s-]/g, '');
  const valid = code.length === ROOM_CODE_LENGTH && [...code].every((c) => CODE_LETTERS.includes(c));
  return valid ? code : null;
}

/** Tidies a typed name. Empty if nothing readable is left. */
export function cleanName(text: string): string {
  const visible = text
    .normalize('NFC')
    // Line breaks and tabs become spaces, other invisible characters go. The
    // joiners (200C, 200D) stay: Hindi names and many emoji need them.
    .replace(/\s+/gu, ' ')
    .replace(/(?![\u200C\u200D])[\p{Cc}\p{Cf}\p{Cs}\p{Co}]/gu, '')
    .trim();
  if (!/[\p{L}\p{N}\p{S}\p{P}]/u.test(visible)) return '';
  return [...visible].slice(0, MAX_NAME_LENGTH).join('').trim();
}

/** Anyone can send anything to a server, so nothing is trusted. Null = ignore it. */
export function parseClientMessage(text: string): ClientMessage | null {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof data !== 'object' || data === null) return null;
  const message = data as Record<string, unknown>;

  switch (message.type) {
    case 'join': {
      const { name, key } = message;
      const skin = (message.skin ?? {}) as Record<string, unknown>;
      if (typeof name !== 'string') return null;
      return {
        type: 'join',
        name,
        skin: parseSkin(asText(skin.kind), asText(skin.color)),
        ...(typeof key === 'string' && { key }),
      };
    }
    case 'settings': {
      const durationMs = MATCH_DURATIONS_MS.find((ms) => ms === message.durationMs);
      const tickMs = GROUP_SPEEDS_MS.find((ms) => ms === message.tickMs);
      if (!durationMs && !tickMs) return null;
      return { type: 'settings', ...(durationMs && { durationMs }), ...(tickMs && { tickMs }) };
    }
    case 'turn': {
      const direction = DIRECTIONS.find((name) => name === message.direction);
      return direction ? { type: 'turn', direction } : null;
    }
    case 'start':
    case 'ping':
    case 'leave':
      return { type: message.type };
    default:
      return null;
  }
}

const asText = (value: unknown) => (typeof value === 'string' ? value : null);

export function packGame(state: GroupState): PackedGame {
  return {
    players: state.players.map(({ id, score, away, out, snake }) => ({
      id,
      score,
      away,
      out,
      cells: packCells(snake),
    })),
    foods: packCells(state.foods),
    remainingMs: state.remainingMs,
    result:
      state.status === 'over'
        ? { winners: groupWinners(state), ranking: rankGroup(state) }
        : null,
  };
}

const packCells = (points: Point[]) => points.map(({ x, y }) => y * GRID_SIZE + x);

export function unpackCells(cells: number[]): Point[] {
  return cells.map((cell) => ({ x: cell % GRID_SIZE, y: Math.floor(cell / GRID_SIZE) }));
}
