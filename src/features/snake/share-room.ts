import { Share } from 'react-native';

import { inviteText } from './group-options';

const WEBSITE = 'https://snake-game-react-native-web.netlify.app';

/** Opens the phone's share menu. The result says what the button should show. */
export async function shareRoom(code: string): Promise<'shared' | 'copied' | 'failed'> {
  try {
    await Share.share({ message: inviteText(code, WEBSITE) });
    return 'shared';
  } catch {
    return 'failed';
  }
}
