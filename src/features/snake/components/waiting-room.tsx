import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ChoiceScreen } from '@/components/choice-screen';
import { OptionGroup } from '@/components/option-group';
import { PrimaryButton } from '@/components/primary-button';
import { colors, spacing } from '@/constants/theme';

import { MAX_GROUP_PLAYERS, MIN_GROUP_PLAYERS } from '../constants';
import { describeSettings, GROUP_SPEED_OPTIONS } from '../group-options';
import type { ClientMessage, RoomView } from '../group-protocol';
import { DURATION_OPTIONS } from '../match-options';
import { shareRoom } from '../share-room';
import { MemberList } from './member-list';

export type RoomProps = {
  room: RoomView;
  myId: string | null;
  isConnected: boolean;
  send: (message: ClientMessage) => void;
  onLeave: () => void;
};

/** Before a game: share the code, see who is in, and the host sets it up. */
export function WaitingRoom({ room, myId, isConnected, send, onLeave }: RoomProps) {
  const [shareLabel, setShareLabel] = useState(SHARE_LABEL);
  const members = room.members.filter(({ left }) => !left);

  const share = async () => {
    const result = await shareRoom(room.code);
    if (result === 'copied') setShareLabel('INVITE COPIED');
    if (result === 'failed') setShareLabel('READ THEM THE CODE');
    setTimeout(() => setShareLabel(SHARE_LABEL), 2500);
  };

  return (
    <ChoiceScreen
      backLabel="Leave"
      onBack={onLeave}
      title="Room code"
      footer={
        <StartButton
          label="START GAME"
          room={room}
          myId={myId}
          isConnected={isConnected}
          send={send}
        />
      }
    >
      <View style={styles.content}>
        <Text
          selectable
          // Read letter by letter, not as a word.
          accessibilityLabel={[...room.code].join(' ')}
          style={styles.code}
        >
          {room.code}
        </Text>
        <PrimaryButton label={shareLabel} onPress={share} secondary />

        <Text accessibilityLiveRegion="polite" style={styles.count}>
          {isConnected
            ? `${members.length} of ${MAX_GROUP_PLAYERS} players`
            : 'Connection lost. Reconnecting…'}
        </Text>
        <MemberList members={members} myId={myId} hostId={room.hostId} />

        {room.hostId === myId ? (
          <>
            <OptionGroup
              label="TIME"
              options={DURATION_OPTIONS}
              selected={room.settings.durationMs}
              onSelect={(durationMs) => send({ type: 'settings', ...room.settings, durationMs })}
            />
            <OptionGroup
              label="SPEED"
              options={GROUP_SPEED_OPTIONS}
              selected={room.settings.tickMs}
              onSelect={(tickMs) => send({ type: 'settings', ...room.settings, tickMs })}
            />
          </>
        ) : (
          <Text style={styles.waiting}>{describeSettings(room.settings)}</Text>
        )}
      </View>
    </ChoiceScreen>
  );
}

type StartButtonProps = Omit<RoomProps, 'onLeave'> & { label: string };

/** Starts a game for the host. Everyone else sees who they are waiting for. */
export function StartButton({ label, room, myId, isConnected, send }: StartButtonProps) {
  if (room.hostId !== myId) {
    const host = room.members.find(({ id }) => id === room.hostId);
    return (
      <Text style={styles.waiting}>Waiting for {host?.name ?? 'the host'} to start</Text>
    );
  }
  const ready = room.members.filter(({ left, away }) => !left && !away);
  const canStart = isConnected && ready.length >= MIN_GROUP_PLAYERS;
  return (
    <PrimaryButton
      label={canStart ? label : 'WAITING FOR FRIENDS'}
      onPress={() => send({ type: 'start' })}
      disabled={!canStart}
    />
  );
}

const SHARE_LABEL = 'INVITE FRIENDS';

const styles = StyleSheet.create({
  content: {
    alignSelf: 'center',
    alignItems: 'center',
    width: '100%',
    maxWidth: 420,
    gap: spacing.md,
  },
  code: {
    color: colors.snakeHead,
    fontSize: 48,
    fontWeight: '900',
    letterSpacing: 8,
    // Letter spacing also follows the last letter. This centers the code again.
    paddingLeft: 8,
  },
  count: {
    color: colors.textMuted,
    fontSize: 16,
    fontWeight: '600',
  },
  waiting: {
    color: colors.textMuted,
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
  },
});
