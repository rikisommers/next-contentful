import type { ColorPalettes } from './types';

/** Palette edited in the theme editor. */
export const customPalettes: ColorPalettes = {
  custom: {
    bodyBackgroundColor: '#F8FBF8',
    backgroundColor: '#ECEBEC',
    surface1: '#F8FBF8',
    surface2: '#F7FCFE',
    surface3:'#C0C6C9',
    backgroundColorInv: '#C0C6C9',
    headingColor: '#6B635E',
    textColor: '#6B635E',
    subtextColor: '#5F6A70',
    textColorInv: '#887F7A',
    navBg:"#C0C6C9",
    accentPri: '#EF7801',
    accentSec: '#FCD00A',
    textAccent:'#4F7D70',
    stateSuccessBackground:'#BED3CD',
    gradStart: '#EF7801', // Using accentPri as gradStart
    gradStop: '#F8FBF8',  // Using bodyBackgroundColor as gradStop
    accentImageBg: '#4D7EA8', // Matching accentPri

  },
};
