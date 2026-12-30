import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, Text, type TextInputInstance, View } from 'react-native';

import { ChoiceScreen } from '@/components/choice-screen';
import { PrimaryButton } from '@/components/primary-button';
import { TextField } from '@/components/text-field';
import { colors, spacing } from '@/constants/theme';
import { MAX_NAME_LENGTH, ROOM_CODE_LENGTH } from '@/features/snake/constants';
import { cleanName, parseRoomCode } from '@/features/snake/group-protocol';
import { ROOMS_URL } from '@/features/snake/rooms-url';
import { getPlayerName, savePlayerName } from '@/features/snake/storage';

// Route "/friends": enter a name, then open a room or join one with its code.
// Invite links open "/friends?code=K7PQ2".
export default function FriendsScreen() {
  const params = useLocalSearchParams<{ code?: string }>();
  const [name, setName] = useState(getPlayerName);
  const [code, setCode] = useState(params.code ?? '');
  const [errors, setErrors] = useState<{ name?: string; code?: string }>({});
  const nameRef = useRef<TextInputInstance>(null);
  const isInvited = !!params.code;

  if (!ROOMS_URL) return <Redirect href="/" />;

  // A message about a mistake goes away as soon as the user starts fixing it.
  const editName = (text: string) => {
    setName(text);
    setErrors({});
  };
  const editCode = (text: string) => {
    setCode(text);
    setErrors({});
  };
  const goToMenu = () => (router.canGoBack() ? router.back() : router.replace('/'));

  /** Remembers the name for next time. False if there is none yet. */
  const keepName = () => {
    const clean = cleanName(name);
    if (!clean) {
      setErrors({ name: 'Enter your name first' });
      nameRef.current?.focus();
      return false;
    }
    setErrors({});
    setName(clean);
    savePlayerName(clean);
    return true;
  };
  const create = () => {
    if (keepName()) router.push('/room');
  };
  const join = () => {
    if (!keepName()) return;
    const valid = parseRoomCode(code);
    if (valid) router.push({ pathname: '/room', params: { code: valid } });
    else setErrors({ code: `A room code has ${ROOM_CODE_LENGTH} letters and numbers` });
  };

  const joinPart = (
    <View style={styles.part}>
      <TextField
        label="ROOM CODE"
        code
        value={code}
        onChangeText={editCode}
        onSubmitEditing={join}
        error={errors.code}
        placeholder="K7PQ2"
        autoCapitalize="characters"
        autoComplete="off"
        // A little longer than the code, so a pasted space or dash fits.
        maxLength={ROOM_CODE_LENGTH + 3}
        returnKeyType="join"
      />
      <PrimaryButton label="JOIN ROOM" onPress={join} secondary={!isInvited} />
    </View>
  );
  const createPart = (
    <View style={styles.part}>
      <PrimaryButton label="CREATE ROOM" onPress={create} secondary={isInvited} />
    </View>
  );

  return (
    <ChoiceScreen
      backLabel="Menu"
      onBack={goToMenu}
      title="Play with friends"
      description="2 to 8 players, each on their own screen. Go through walls, but don't bite yourself. The last snake alive wins, or the best score when time runs out."
    >
      <View style={styles.form}>
        <TextField
          ref={nameRef}
          label="YOUR NAME"
          value={name}
          onChangeText={editName}
          onSubmitEditing={isInvited ? join : undefined}
          error={errors.name}
          placeholder="What friends call you"
          autoCapitalize="words"
          autoComplete="off"
          maxLength={MAX_NAME_LENGTH}
          returnKeyType="done"
        />
        {/* Whoever followed an invite wants to join, so that comes first. */}
        {isInvited ? joinPart : createPart}
        <Text style={styles.or}>or</Text>
        {isInvited ? createPart : joinPart}
      </View>
    </ChoiceScreen>
  );
}

const styles = StyleSheet.create({
  form: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 360,
    gap: spacing.md,
  },
  part: {
    alignItems: 'center',
    gap: spacing.md,
  },
  or: {
    color: colors.textMuted,
    fontSize: 16,
    textAlign: 'center',
  },
});
