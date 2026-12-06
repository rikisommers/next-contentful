import { useState } from 'react';
import { useThemeContext } from '../context/themeContext';
import type { ThemeValue } from '../../utils/themes/config/default-theme';
import { isEnabled } from '../../lib/flags';

const SOUND_FILES = {
  click: "/audio/click_04.wav",
  beepOn: "/audio/beep_short_on.wav",
  beepOff: "/audio/beep_short_off.wav",
  plink: "/audio/digi_plink.wav",
  drip: "/audio/pop_drip.wav",
  marimba: "/audio/music_marimba_chord.wav",
};

export type SoundName = keyof typeof SOUND_FILES;

/** Audio elements by sound name. Indexed with theme values, so any key may be missing. */
export type AudioRefs = Partial<Record<string, HTMLAudioElement>>;

let sharedAudioRefs: AudioRefs | null = null;

// Created once and shared. preload="none" means nothing is downloaded until a sound is played.
const initializeAudioRefs = (): AudioRefs => {
  if (typeof window === "undefined") return {};
  if (!sharedAudioRefs) {
    sharedAudioRefs = Object.fromEntries(
      Object.entries(SOUND_FILES).map(([name, src]) => {
        const audio = new Audio();
        audio.preload = "none";
        audio.src = src;
        return [name, audio];
      })
    );
  }
  return sharedAudioRefs;
};

/**
 * Play a sound from the start.
 * @param audioRef - The audio element to play
 * @param volume - Volume from the theme (0-1)
 * @param isAudio - Whether sound is enabled in the theme
 */
export const playAudio = (
  audioRef: HTMLAudioElement | null | undefined,
  volume: ThemeValue,
  isAudio: ThemeValue
) => {
  if (audioRef && isAudio && isEnabled('audio')) {
    try {
      audioRef.volume = Number(volume) || 0;
      audioRef.currentTime = 0;

      // Handle browser autoplay policy
      audioRef.play().catch((error: unknown) => {
        // Autoplay being prevented is normal on first page load
        if (!(error instanceof DOMException && error.name === 'NotAllowedError')) {
          console.error("Error playing audio:", error);
        }
      });
    } catch (error) {
      console.error("Error playing audio:", error);
    }
  }
};

// Update volume function
export const updateVolume = (audioRefs: AudioRefs, volume: number) => {
  Object.values(audioRefs).forEach((audio) => {
    if (audio) {
      audio.volume = volume;
    }
  });
};

// Toggle audio function
export const toggleAudio = (audioRefs: AudioRefs, isAudioOn: boolean) => {
  Object.values(audioRefs).forEach((audio) => {
    if (audio) {
      audio.muted = !isAudioOn;
    }
  });
};

// Custom hook to manage audio controls
export const useAudioControls = () => {
  const { currentTheme } = useThemeContext();
  const [audioRefs] = useState(initializeAudioRefs);
  const play = (name: SoundName) =>
    playAudio(audioRefs[name], currentTheme.data.audioVolume, currentTheme.data.audioEnabled);

  return {
    audioRefs,
    playClick: () => play("click"),
    playBeepOn: () => play("beepOn"),
    playBeepOff: () => play("beepOff"),
    playPlink: () => play("plink"),
    playDrip: () => play("drip"),
    playMarimba: () => play("marimba"),
  };
};
