import { Asset } from 'expo-asset';
import { useEffect, useState } from 'react';

const MUSIC: number = require('../../../assets/sounds/music.wav');

/** The song is 13.7 seconds long, so this lasts about 7 minutes. */
const COPIES = 30;

/** A plain WAV file is a 44-byte label followed by the sound itself. */
const HEADER_BYTES = 44;

let longTrack: Promise<string> | undefined;

/**
 * Browsers loop a sound by jumping back to its start, and that jump can be
 * heard as a pause. So join many copies into one long track, like taping the
 * same song back to back: there is no jump to hear between copies.
 * Until it is ready, or if it fails, the normal file plays.
 */
export function useMusicSource(): number | string {
  const [source, setSource] = useState<number | string>(MUSIC);

  useEffect(() => {
    let isActive = true;
    // Built once and kept, so later games start with it straight away.
    longTrack ??= buildLongTrack();
    longTrack
      .then((url) => {
        if (isActive) setSource(url);
      })
      .catch((error) => {
        longTrack = undefined;
        console.warn('Could not prepare gapless music', error);
      });
    return () => {
      isActive = false;
    };
  }, []);

  return source;
}

async function buildLongTrack(): Promise<string> {
  const response = await fetch(Asset.fromModule(MUSIC).uri);
  if (!response.ok) throw new Error(`Music download failed: ${response.status}`);
  const file = await response.arrayBuffer();

  const header = file.slice(0, HEADER_BYTES);
  const sound = file.slice(HEADER_BYTES);

  // The label states the file's length in two places. Update both.
  const label = new DataView(header);
  const DATA_MARK = 0x64617461; // the letters "data"
  if (label.getUint32(36) !== DATA_MARK) throw new Error('Unexpected WAV layout');
  const soundBytes = sound.byteLength * COPIES;
  label.setUint32(4, HEADER_BYTES - 8 + soundBytes, true);
  label.setUint32(40, soundBytes, true);

  const copies = Array.from({ length: COPIES }, () => sound);
  return URL.createObjectURL(new Blob([header, ...copies], { type: 'audio/wav' }));
}
