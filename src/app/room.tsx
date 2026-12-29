import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator } from 'react-native';

import { ChoiceScreen } from '@/components/choice-screen';
import { PrimaryButton } from '@/components/primary-button';
import { colors } from '@/constants/theme';
import { GroupEnding } from '@/features/snake/components/group-ending';
import { GroupMatch } from '@/features/snake/components/group-match';
import { GroupResults } from '@/features/snake/components/group-results';
import { WaitingRoom } from '@/features/snake/components/waiting-room';
import { ERROR_TEXTS } from '@/features/snake/group-options';
import { parseRoomCode } from '@/features/snake/group-protocol';
import { ROOMS_URL } from '@/features/snake/rooms-url';
import { getMuted, getPlayerName, getSkin, saveMuted } from '@/features/snake/storage';
import { useRoom } from '@/features/snake/use-room';

// Route "/room" opens a new room, "/room?code=K7PQ2" joins that one.
export default function RoomScreen() {
  const params = useLocalSearchParams<{ code?: string }>();
  const [name] = useState(getPlayerName);

  if (!ROOMS_URL) return <Redirect href="/" />;
  // Opened from a link, without having entered a name.
  if (!name) return <Redirect href={{ pathname: '/friends', params }} />;
  return (
    <Room
      serverUrl={ROOMS_URL}
      name={name}
      code={parseRoomCode(params.code ?? '') ?? undefined}
    />
  );
}

type Props = { serverUrl: string; name: string; code?: string };

/** Shows the part of the room that fits the moment: waiting, playing or results. */
function Room({ serverUrl, name, code: codeInUrl }: Props) {
  const [skin] = useState(getSkin);
  const [muted, setMuted] = useState(getMuted);
  const { status, error, room, game, myId, send, retry, subscribeEvents } = useRoom({
    serverUrl,
    name,
    skin,
    code: codeInUrl,
  });

  // A new room just got its code. In the URL, reloading the page comes back here.
  const code = room?.code;
  useEffect(() => {
    if (code) router.setParams({ code });
  }, [code]);

  const isOver = !!game?.result;
  const showsResults = useLater(isOver, LAST_LOOK_MS);
  const [showsRoom, setShowsRoom] = useState(false);
  // A new game brings everyone back to the board.
  if (showsRoom && !isOver) setShowsRoom(false);

  const toggleMute = () => {
    setMuted(!muted);
    saveMuted(!muted);
  };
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

  const shared = { room, myId, send, isConnected: status === 'joined', onLeave: goBack };
  // Someone who joined after the game has no part in it.
  const played = game?.players.some(({ id }) => id === myId);

  const getContent = () => {
    if (!game || !played || showsRoom) return <WaitingRoom {...shared} />;
    if (game.result && showsResults) {
      return (
        <GroupResults
          {...shared}
          game={game}
          result={game.result}
          onShowRoom={() => setShowsRoom(true)}
        />
      );
    }
    return (
      <GroupMatch
        {...shared}
        game={game}
        subscribeEvents={subscribeEvents}
        muted={muted}
        onToggleMute={toggleMute}
      />
    );
  };
  const hasWon = !!myId && !!game?.result?.winners.includes(myId);

  return (
    <>
      {getContent()}
      <GroupEnding
        outcome={game?.result && played ? (hasWon ? 'won' : 'lost') : null}
        isTimeUp={game?.remainingMs === 0}
        muted={muted}
      />
    </>
  );
}

/** Time to see how the game ended, and who won, before the results cover it. */
const LAST_LOOK_MS = 2500;

/** Follows `value`, but turns true only after a delay. */
function useLater(value: boolean, delayMs: number): boolean {
  const [isDue, setIsDue] = useState(false);
  useEffect(() => {
    if (!value) return;
    const timer = setTimeout(() => setIsDue(true), delayMs);
    return () => {
      clearTimeout(timer);
      setIsDue(false);
    };
  }, [value, delayMs]);
  return value && isDue;
}
