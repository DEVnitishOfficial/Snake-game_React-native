// What players see and choose around a group game: labels, texts and links.

import { GROUP_SPEEDS_MS } from './constants';
import type { GroupEvent, OutReason } from './group-engine';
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
  bitSelf: 'Bit their own tail',
  left: 'Left the game',
};

/** What happened, to one player or several, and the same when "you" are among them. */
const OUT_NEWS: Record<
  OutReason,
  { one: string; many: string; you: string; youAndOthers: string }
> = {
  bitSelf: {
    one: 'bit their own tail',
    many: 'bit their own tails',
    you: 'bit your own tail',
    youAndOthers: 'bit your own tails',
  },
  left: {
    one: 'left the game',
    many: 'left the game',
    you: 'left the game',
    youAndOthers: 'left the game',
  },
};

/** "Ravi bit their own tail". Players who went out together, in the same way, share a line. */
export function describeOuts(
  events: GroupEvent[],
  members: RoomMember[],
  myId: string | null,
): string[] {
  return (Object.keys(OUT_NEWS) as OutReason[]).flatMap((reason) => {
    const ids = events
      .filter((event) => event.type === 'out' && event.reason === reason)
      .map(({ playerId }) => playerId);
    if (ids.length === 0) return [];

    const isMe = ids.includes(myId ?? '');
    const names = [
      ...(isMe ? ['You'] : []),
      ...ids.filter((id) => id !== myId).map((id) => nameOf(id, members)),
    ];
    // A long list of names doesn't fit a phone.
    const shown =
      names.length > 3 ? [...names.slice(0, 2), `${names.length - 2} others`] : names;
    const news = OUT_NEWS[reason];
    const isSeveral = names.length > 1;
    const text = isMe
      ? news[isSeveral ? 'youAndOthers' : 'you']
      : news[isSeveral ? 'many' : 'one'];
    return `${listNames(shown)} ${text}`;
  });
}

function nameOf(id: string, members: RoomMember[]): string {
  return members.find((member) => member.id === id)?.name ?? 'Someone';
}

/** "Asha", "Asha and Ravi", "Asha, Ravi and Meera" */
function listNames(names: string[]): string {
  if (names.length === 1) return names[0];
  return `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
}

/** "You win!", "Ravi wins!" or, after an exact tie, "Ravi and you share the win". */
export function describeWinners(
  { winners }: NonNullable<PackedGame['result']>,
  members: RoomMember[],
  myId: string | null,
): string {
  const others = winners.filter((id) => id !== myId).map((id) => nameOf(id, members));
  const isMine = winners.length > others.length;
  if (winners.length === 1) return isMine ? 'You win!' : `${others[0]} wins!`;

  return `${listNames(isMine ? [...others, 'you'] : others)} share the win`;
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
