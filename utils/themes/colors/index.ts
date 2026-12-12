/**
 * Colour palettes for all themes, grouped by family. The order here is the order the
 * theme editor lists them in.
 * @module utils/themes/colors
 */
import type { ColorPalettes } from './types';
import { corePalettes } from './core';
import { retroComputerPalettes } from './retro-computers';
import { customPalettes } from './custom';
import { consolePalettes } from './consoles';
import { carPalettes } from './cars';
import { animePalettes } from './anime';
import { pixelArtPalettes } from './pixel-art';
import { moodPalettes } from './moods';
import { namedPalettes } from './named';
import { printPalettes } from './print';

export type { ColorPalette, ColorPalettes } from './types';

export const soundThemes = {
  default: 'default',
  click: 'click',
};

export const colorThemes: ColorPalettes = {
  ...corePalettes,
  ...retroComputerPalettes,
  ...customPalettes,
  ...consolePalettes,
  ...carPalettes,
  ...animePalettes,
  ...pixelArtPalettes,
  ...moodPalettes,
  ...namedPalettes,
  ...printPalettes,
};
