// What players see and choose around a group game: labels, texts and links.

import { GROUP_SPEEDS_MS } from './constants';
import type { OutReason } from './group-engine';
import type { GroupSettings, PackedGame, RoomMember } from './group-protocol';
import { DURATION_OPTIONS, speedNumber } from './match-options';
import type { RoomState } from './room-client';

export const GROUP_SPEED_OPTIONS = GROUP_SPEEDS_MS.map((value) => ({
  value,
  label: String(speedNumber(value)),
}));

export function describeSettings({ durationMs, tickMs }: GroupSettings): string {
  const time = DURATION_OPTIONS.find(({ value }) => value === durationMs)?.label;
  return `${time} · Speed ${speedNumber(tickMs)}`;
}

/** The link opens the join screen with the code already filled in. */
export function inviteText(code: string, website: string): string {
  return `Play Snake Rush with me! Room code: ${code}\n${website}/friends?code=${code}`;
}

export const OUT_TEXTS: Record<OutReason, string> = {
  hitWall: 'Hit a wall',
  bitSelf: 'Bit their own tail',
  left: 'Left the game',
};

/** "You win!", "Ravi wins!" or, after an exact tie, "Ravi and you share the win". */
export function describeWinners(
  { winners }: NonNullable<PackedGame['result']>,
  members: RoomMember[],
  myId: string | null,
): string {
  const others = winners
    .filter((id) => id !== myId)
    .map((id) => members.find((member) => member.id === id)?.name ?? 'Someone');
  const isMine = winners.length > others.length;
  if (winners.length === 1) return isMine ? 'You win!' : `${others[0]} wins!`;

  const names = isMine ? [...others, 'you'] : others;
  return `${names.slice(0, -1).join(', ')} and ${names.at(-1)} share the win`;
}

export const ERROR_TEXTS: Record<NonNullable<RoomState['error']>, string> = {
  offline: "Can't reach the game server. Check your internet connection.",
  notFound: 'No room has this code. It may be mistyped, or the room has closed.',
  full: 'This room is full. 8 friends are already in.',
  started: 'A game is running in this room. You can join when it is over.',
  badName: 'Please enter a name so your friends know who you are.',
  closed: 'This room closed because nobody played for a while.',
  replaced: 'You joined this room from another place, so this one was closed.',
};
