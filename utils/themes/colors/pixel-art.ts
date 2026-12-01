import type { ColorPalettes } from './types';

/** Pixel-art and CGA palettes. */
export const pixelArtPalettes: ColorPalettes = {
  akc12: {
    bodyBackgroundColor: '#000000', // Black
    backgroundColor: '#1A1A1A', // Dark gray
    surface1: '#333333', // Medium gray
    surface2: '#4D4D4D', // Light gray
    surface3: '#666666', // Lighter gray
    backgroundColorInv: '#FFFFFF', // White
    headingColor: '#00FFFF', // Cyan
    textColor: '#00FF00', // Green
    subtextColor: '#008080', // Teal
    textColorInv: '#000000', // Black
    navBg: '#333333', // Medium gray
    accentPri: '#FF0000', // Red
    accentSec: '#0000FF', // Blue
    textAccent: '#FFFF00', // Yellow
    stateSuccessBackground: '#008000', // Dark green
    gradStart: '#FF0000', // Using accentPri as gradStart
    gradStop: '#1A1A1A',  // Using bodyBackgroundColor as gradStop
    accentImageBg: '#4D7EA8',

  },

  taikonColor24: {
    bodyBackgroundColor: '#1A1A1A', // Dark gray
    backgroundColor: '#2D2D2D', // Medium gray
    surface1: '#404040', // Light gray
    surface2: '#535353', // Lighter gray
    surface3: '#666666', // Even lighter gray
    backgroundColorInv: '#F0F0F0', // Very light gray
    headingColor: '#FF6B6B', // Soft red
    textColor: '#4ECDC4', // Turquoise
    subtextColor: '#45B7A0', // Dark turquoise
    textColorInv: '#1A1A1A', // Dark gray
    navBg: '#404040', // Light gray
    accentPri: '#FF6B6B', // Soft red
    accentSec: '#4ECDC4', // Turquoise
    textAccent: '#FF8C42', // Orange
    stateSuccessBackground: '#6BFF74', // Light green
    gradStart: '#FF6B6B', // Using accentPri as gradStart
    gradStop: '#2D2D2D',  // Using bodyBackgroundColor as gradStop
    accentImageBg: '#FF6B6B', // Matching accentPri
  },

  eightVision: {
    bodyBackgroundColor: '#000000', // Black
    backgroundColor: '#21211F', // Very dark gray
    surface1: '#3F3F3B', // Dark gray
    surface2: '#5D5D57', // Medium gray
    surface3: '#7B7B73', // Light gray
    backgroundColorInv: '#FFFFFF', // White
    headingColor: '#55FFFF', // Cyan
    textColor: '#55FF55', // Green
    subtextColor: '#FFFF55', // Yellow
    textColorInv: '#000000', // Black
    navBg: '#3F3F3B', // Dark gray
    accentPri: '#FF55FF', // Magenta
    accentSec: '#5555FF', // Blue
    textAccent: '#FFFFFF', // White
    stateSuccessBackground: '#00AA00', // Dark green
    gradStart: 'red', // Using accentPri as gradStart
    gradStop: 'blue',  // Using bodyBackgroundColor as gradStop
    accentImageBg: '#FF55FF', // Matching accentPri
  },

  cgaPalette0Low: {
    bodyBackgroundColor: '#000000', // Black
    backgroundColor: '#0000AA', // Blue
    surface1: '#00AA00', // Green
    surface2: '#00AAAA', // Cyan
    surface3: '#AA0000', // Red
    backgroundColorInv: '#FFFFFF', // White
    headingColor: '#AA00AA', // Magenta
    textColor: '#AAAAAA', // Light gray
    subtextColor: '#555555', // Dark gray
    textColorInv: '#000000', // Black
    navBg: '#0000AA', // Blue
    accentPri: '#AA0000', // Red
    accentSec: '#00AA00', // Green
    textAccent: '#AA00AA', // Magenta
    stateSuccessBackground: '#00AA00', // Green
    gradStart: '#AA0000', // Using accentPri as gradStart
    gradStop: '#0000AA',  // Using bodyBackgroundColor as gradStop
    accentImageBg: '#4D7EA8',

  },
};
