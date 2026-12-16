import type { ColorPalettes } from './types';

/** Printed matter: colours taken from paper and ink. */
export const printPalettes: ColorPalettes = {
  /** Mid-century pulp science fiction magazines: aged newsprint, black ink, cover red, mustard and teal. */
  analog: {
    bodyBackgroundColor: '#EADBB8', // aged paper
    backgroundColor: '#DDCA9E',     // a darker, handled page
    surface1: '#F2E6C9',            // fresh stock
    surface2: '#CDB88A',            // foxed edge
    surface3: '#BFA673',            // card cover
    backgroundColorInv: '#2A2118',  // ink
    headingColor: '#8E1F14',        // cover red
    textColor: '#2A2118',           // ink
    subtextColor: '#5A4632',        // faded ink
    textColorInv: '#F2E6C9',        // paper
    navBg: '#DDCA9E',
    accentPri: '#B3261E',           // cover red
    accentSec: '#D4A017',           // mustard
    textAccent: '#1D5C58',          // teal ink
    stateSuccessBackground: '#1D5C58',
    gradStart: '#E0A526',           // sunset over the rocket field
    gradStop: '#EADBB8',            // into the paper
    accentImageBg: '#B3261E',
  },
};
