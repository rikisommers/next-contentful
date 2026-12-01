import type { ColorPalettes } from './types';

/** Game consoles (NES, Game Boy, Sega). */
export const consolePalettes: ColorPalettes = {
  nes: {
    bodyBackgroundColor: '#000000',
    backgroundColor: '#7C7C7C',
    surface1: '#BCBCBC',
    surface2: '#FC9838',
    surface3:'#F8D800',
    backgroundColorInv: '#FFFFFF',
    headingColor: '#FC9838',
    textColor: '#FFFFFF',
    subtextColor: '#BCBCBC',
    textColorInv: '#000000',
    navBg:"#7C7C7C",
    accentPri: '#FC9838',
    accentSec: '#F8D800',
    textAccent:'#00B800',
    stateSuccessBackground:'#00B800',
    gradStart: '#FC9838', // Using accentPri as gradStart
    gradStop: '#7C7C7C',  // Using bodyBackgroundColor as gradStop
    accentImageBg: '#4D7EA8', // Matching accentPri

  },
  gameboy: {
    bodyBackgroundColor: '#0F380F',
    backgroundColor: '#306230',
    surface1: '#8BAC0F',
    surface2: '#9BBC0F',
    surface3:'#AAC0AA',
    backgroundColorInv: '#AAC0AA',
    headingColor: '#9BBC0F',
    textColor: '#0F380F',
    subtextColor: '#306230',
    textColorInv: '#AAC0AA',
    navBg:"#306230",
    accentPri: '#9BBC0F',
    accentSec: '#8BAC0F',
    textAccent:'#0F380F',
    stateSuccessBackground:'#8BAC0F',
    gradStart: '#9BBC0F', // Using accentPri as gradStart
    gradStop: '#306230',  // Using bodyBackgroundColor as gradStop
    accentImageBg: '#4D7EA8', // Matching accentPri

  },
  sega: {
    bodyBackgroundColor: '#000000',
    backgroundColor: '#0000FF',
    surface1: '#FF0000',
    surface2: '#FFFF00',
    surface3:'#00FF00',
    backgroundColorInv: '#FFFFFF',
    headingColor: '#FFFF00',
    textColor: '#FFFFFF',
    subtextColor: '#00FF00',
    textColorInv: '#000000',
    navBg:"#0000FF",
    accentPri: '#FFFF00',
    accentSec: '#00FF00',
    textAccent:'#FF00FF',
    stateSuccessBackground:'#00FF00',
    gradStart: '#FFFF00', // Using accentPri as gradStart
    gradStop: '#0000FF',  // Using bodyBackgroundColor as gradStop
    accentImageBg: '#4D7EA8', // Matching accentPri

  },
};
