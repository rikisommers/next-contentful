import type { ColorPalettes } from './types';

/** Palette edited in the theme editor. */
export const customPalettes: ColorPalettes = {
  custom: {
    bodyBackgroundColor: '#F8FBF8',
    backgroundColor: '#4a484b',
    surface1: '#F8FBF8',
    surface2: '#F7FCFE',
    surface3:'#C0C6C9',
    backgroundColorInv: '#C0C6C9',
    headingColor: '#887F7A',
    textColor: '#887F7A',
    subtextColor: '#C0C6C9',
    textColorInv: '#887F7A',
    navBg:"#C0C6C9",
    accentPri: '#EF7801',
    accentSec: '#FCD00A',
    textAccent:'#BED3CD',
    stateSuccessBackground:'#BED3CD',
    gradStart: '#EF7801', // Using accentPri as gradStart
    gradStop: '#F8FBF8',  // Using bodyBackgroundColor as gradStop
    accentImageBg: '#4D7EA8', // Matching accentPri

  },
};
