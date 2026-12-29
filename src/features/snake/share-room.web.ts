import { inviteText } from './group-options';

/** Phones have a share menu. Computers mostly don't, so there the invite is copied. */
export async function shareRoom(code: string): Promise<'shared' | 'copied' | 'failed'> {
  const text = inviteText(code, window.location.origin);
  const isTouchDevice = window.matchMedia('(pointer: coarse)').matches;
  try {
    if (isTouchDevice && navigator.share) {
      await navigator.share({ text });
      return 'shared';
    }
    await navigator.clipboard.writeText(text);
    return 'copied';
  } catch (error) {
    // Closing the share menu without choosing an app is not a failure.
    return error instanceof Error && error.name === 'AbortError' ? 'shared' : 'failed';
  }
}
