import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { ChoiceScreen } from '@/components/choice-screen';
import { OptionGroup } from '@/components/option-group';
import { PrimaryButton } from '@/components/primary-button';
import { colors, spacing } from '@/constants/theme';
import { MemberList } from '@/features/snake/components/member-list';
import { MAX_GROUP_PLAYERS, MIN_GROUP_PLAYERS } from '@/features/snake/constants';
import {
  describeSettings,
  ERROR_TEXTS,
  GROUP_SPEED_OPTIONS,
} from '@/features/snake/group-options';
import { parseRoomCode } from '@/features/snake/group-protocol';
import { DURATION_OPTIONS } from '@/features/snake/match-options';
import { ROOMS_URL } from '@/features/snake/rooms-url';
import { shareRoom } from '@/features/snake/share-room';
import { getPlayerName, getSkin } from '@/features/snake/storage';
import { useRoom } from '@/features/snake/use-room';

// Route "/room" opens a new room, "/room?code=K7PQ2" joins that one.
export default function RoomScreen() {
  const params = useLocalSearchParams<{ code?: string }>();
  const [name] = useState(getPlayerName);

  if (!ROOMS_URL) return <Redirect href="/" />;
  // Opened from a link, without having entered a name.
  if (!name) return <Redirect href={{ pathname: '/friends', params }} />;
  return (
    <WaitingRoom
      serverUrl={ROOMS_URL}
      name={name}
      code={parseRoomCode(params.code ?? '') ?? undefined}
    />
  );
}

type Props = { serverUrl: string; name: string; code?: string };

function WaitingRoom({ serverUrl, name, code: codeInUrl }: Props) {
  const [skin] = useState(getSkin);
  const { status, error, room, myId, send, retry } = useRoom({
    serverUrl,
    name,
    skin,
    code: codeInUrl,
  });
  const [shareLabel, setShareLabel] = useState(SHARE_LABEL);

  // A new room just got its code. In the URL, reloading the page comes back here.
  const code = room?.code;
  useEffect(() => {
    if (code) router.setParams({ code });
  }, [code]);

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/friends'));

  if (status === 'failed' && error) {
    return (
      <ChoiceScreen
        backLabel="Back"
        onBack={goBack}
        title="Not in the room"
        description={ERROR_TEXTS[error]}
        footer={
          error === 'offline' ? (
            <PrimaryButton label="TRY AGAIN" onPress={retry} />
          ) : (
            <PrimaryButton label="BACK" onPress={goBack} />
          )
        }
      />
    );
  }
  if (!room) {
    return (
      <ChoiceScreen backLabel="Back" onBack={goBack} title="Connecting…">
        <ActivityIndicator size="large" color={colors.snake} />
      </ChoiceScreen>
    );
  }

  const members = room.members.filter(({ left }) => !left);
  const isHost = room.hostId === myId;
  const host = members.find(({ id }) => id === room.hostId);
  const isPlaying = room.phase === 'countdown' || room.phase === 'playing';
  const canStart =
    status === 'joined' && members.filter(({ away }) => !away).length >= MIN_GROUP_PLAYERS;

  const share = async () => {
    const result = await shareRoom(room.code);
    if (result === 'copied') setShareLabel('INVITE COPIED');
    if (result === 'failed') setShareLabel('READ THEM THE CODE');
    setTimeout(() => setShareLabel(SHARE_LABEL), 2500);
  };

  const footer = isPlaying ? (
    <Text style={styles.waiting}>The game is running…</Text>
  ) : isHost ? (
    <PrimaryButton
      label={canStart ? 'START GAME' : 'WAITING FOR FRIENDS'}
      onPress={() => send({ type: 'start' })}
      disabled={!canStart}
    />
  ) : (
    <Text style={styles.waiting}>Waiting for {host?.name ?? 'the host'} to start</Text>
  );

  return (
    <ChoiceScreen backLabel="Leave" onBack={goBack} title="Room code" footer={footer}>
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
          {status === 'reconnecting'
            ? 'Connection lost. Reconnecting…'
            : `${members.length} of ${MAX_GROUP_PLAYERS} players`}
        </Text>
        <MemberList members={members} myId={myId} hostId={room.hostId} />

        {isHost && !isPlaying ? (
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
