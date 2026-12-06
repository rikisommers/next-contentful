import { useState } from 'react';
import { useThemeContext } from '../context/themeContext';
import { getAudioRefs, playAudio, type AudioRefs, type SoundName } from '../../lib/audio';

export { playAudio, type AudioRefs, type SoundName };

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
  const [audioRefs] = useState(getAudioRefs);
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
