/**
 * Interface sounds, framework-free so React and the Lit elements share one set of audio
 * elements. Nothing downloads until a sound plays (`preload="none"`), and nothing plays when the
 * audio flag or the theme turns sound off.
 * @module lib/audio
 */
import { isEnabled } from './flags';

export const SOUND_FILES = {
  click: '/audio/click_04.wav',
  beepOn: '/audio/beep_short_on.wav',
  beepOff: '/audio/beep_short_off.wav',
  plink: '/audio/digi_plink.wav',
  drip: '/audio/pop_drip.wav',
  marimba: '/audio/music_marimba_chord.wav',
};

export type SoundName = keyof typeof SOUND_FILES;

/** Audio elements by sound name. Indexed with theme values, so any key may be missing. */
export type AudioRefs = Partial<Record<string, HTMLAudioElement>>;

let shared: AudioRefs | null = null;

/** The shared audio elements, created on first use (none on the server). */
export function getAudioRefs(): AudioRefs {
  if (typeof window === 'undefined') return {};
  if (!shared) {
    shared = Object.fromEntries(
      Object.entries(SOUND_FILES).map(([name, src]) => {
        const audio = new Audio();
        audio.preload = 'none';
        audio.src = src;
        return [name, audio];
      })
    );
  }
  return shared;
}

/**
 * Plays a sound from the start.
 * @param audio - The audio element to play
 * @param volume - Volume from the theme (0-1)
 * @param on - Whether the theme has sound on
 */
export function playAudio(audio: HTMLAudioElement | null | undefined, volume: unknown, on: unknown): void {
  if (!audio || !on || !isEnabled('audio')) return;
  try {
    audio.volume = Math.min(1, Math.max(0, Number(volume) || 0));
    audio.currentTime = 0;
    audio.play().catch((error: unknown) => {
      // Browsers block sound until the first interaction; that's expected.
      if (!(error instanceof DOMException && error.name === 'NotAllowedError')) console.error('Error playing audio:', error);
    });
  } catch (error) {
    console.error('Error playing audio:', error);
  }
}

/** Plays a sound by name; unknown names are ignored. */
export function playSound(name: string, volume: unknown, on: unknown): void {
  playAudio(getAudioRefs()[name], volume, on);
}
