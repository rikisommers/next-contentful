/**
 * Interface sounds, supplied by the host. The library plays nothing by itself: the host registers
 * a player with `setSoundPlayer()` (the site does in `pages/_app.tsx`, with `lib/audio`), and
 * the elements ask for sounds by name.
 * @module elements/components/sound
 */
import { cssVar } from './env'; // not ./base: the host imports this module up front, without Lit

/** Plays a named sound at a volume (0-1). Unknown names should be ignored. */
export type SoundPlayer = (name: string, volume: number) => void;

let player: SoundPlayer | null = null;

/** Registers the host's sound player; `null` turns sound off. */
export function setSoundPlayer(next: SoundPlayer | null): void {
  player = next;
}

/**
 * Plays a theme sound for an element: `sound` if given, else the sound named by the theme variable
 * (`--audio-primary-button`, `--audio-secondary-button`...), else "click". Silent unless a player
 * is registered and `--audio-enabled` is "true"; the volume is `--audio-volume` (default 1).
 */
export function playThemeSound(el: Element, variable: string, sound?: string): void {
  if (!player || cssVar(el, '--audio-enabled') !== 'true') return;
  const volume = Number(cssVar(el, '--audio-volume') || 1);
  player(sound || cssVar(el, variable) || 'click', Number.isFinite(volume) ? Math.min(1, Math.max(0, volume)) : 1);
}
