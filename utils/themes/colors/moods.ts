import type { ColorPalettes } from './types';

/** Palettes named for a mood (metallic chic, vibrant but calm…). */
export const moodPalettes: ColorPalettes = {
  metallicChic: {
    bodyBackgroundColor: '#607D8B', // Blue gradient
    backgroundColor: '#D1C4E9', // Metallic touches
    surface1: '#7891A1', // Lighter blue gradient
    surface2: '#E0D6F2', // Lighter metallic
    surface3: '#4E6875', // Darker blue gradient
    backgroundColorInv: '#FFFFFF', // White
    headingColor: '#455A64', // Darker blue
    textColor: '#212121', // Almost black
    subtextColor: '#757575', // Gray
    textColorInv: '#FFFFFF', // White
    navBg: '#D1C4E9', // Metallic touches
    accentPri: '#3F51B5', // Indigo
    accentSec: '#7986CB', // Lighter indigo
    textAccent: '#5C6BC0', // Mid indigo
    stateSuccessBackground: '#81C784', // Light green
    gradStart: '#3F51B5', // Using accentPri as gradStart
    gradStop: '#D1C4E9',  // Using bodyBackgroundColor as gradStop
    accentImageBg: '#4D7EA8', // Matching accentPri

  },

  deepVintageMood: {
    bodyBackgroundColor: '#173F5F', // Deep blue gradient
    backgroundColor: '#D98E5D', // Earthy terracotta
    surface1: '#1D4E75', // Lighter deep blue
    surface2: '#E0A575', // Lighter terracotta
    surface3: '#B0A19D', // Metallic touches
    backgroundColorInv: '#FFFFFF', // White
    headingColor: '#000000', // Black
    textColor: '#FFFFFF', // White
    subtextColor: '#B0A19D', // Metallic touches
    textColorInv: '#000000', // Black
    navBg: '#173F5F', // Deep blue gradient
    accentPri: '#D98E5D', // Earthy terracotta
    accentSec: '#B0A19D', // Metallic touches
    textAccent: '#E0A575', // Lighter terracotta
    stateSuccessBackground: '#4CAF50', // Green
    gradStart: '#D98E5D', // Using accentPri as gradStart
    gradStop: '#D98E5D',  // Using bodyBackgroundColor as gradStop
    accentImageBg: '#4D7EA8', // Matching accentPri

  },

  coolAndCollected: {
    bodyBackgroundColor: '#004D4D', // Deep teal
    backgroundColor: '#C5CAE9', // Bright metallics
    surface1: '#006666', // Lighter deep teal
    surface2: '#D0D4F0', // Lighter bright metallics
    surface3: '#003333', // Darker deep teal
    backgroundColorInv: '#FFFFFF', // White
    headingColor: '#001F1F', // Darkest teal
    textColor: '#FFFFFF', // White
    subtextColor: '#A4A8C7', // Darker bright metallics
    textColorInv: '#004D4D', // Deep teal
    navBg: '#004D4D', // Deep teal
    accentPri: '#3F51B5', // Indigo
    accentSec: '#5C6BC0', // Lighter indigo
    textAccent: '#9FA8DA', // Light indigo
    stateSuccessBackground: '#4CAF50', // Green
    gradStart: '#3F51B5', // Using accentPri as gradStart
    gradStop: '#C5CAE9',  // Using bodyBackgroundColor as gradStop
    accentImageBg: '#3F51B5', // Matching accentPri
  },

  earthyAndSerene: {
    bodyBackgroundColor: '#E0C097', // Sandy tones
    backgroundColor: '#6B6B6B', // Slate gray
    surface1: '#B37445', // Clay
    surface2: '#7EC8E3', // Sky blue
    surface3: '#3B7A57', // Fern green
    backgroundColorInv: '#FFFFFF', // White
    headingColor: '#4A4A4A', // Darker slate gray
    textColor: '#333333', // Dark gray
    subtextColor: '#555555', // Medium gray
    textColorInv: '#FFFFFF', // White
    navBg: '#6B6B6B', // Slate gray
    accentPri: '#B37445', // Clay
    accentSec: '#3B7A57', // Fern green
    textAccent: '#E0C097', // Sandy tones
    stateSuccessBackground: '#4CAF50', // Green
    gradStart: '#B37445', // Using accentPri as gradStart
    gradStop: '#6B6B6B',  // Using bodyBackgroundColor as gradStop
    accentImageBg: '#B37445', // Matching accentPri
  },

  textureAndContrast: {
    bodyBackgroundColor: '#212121', // Dark gray
    backgroundColor:'#212121', // White
    surface1: '#D81B60', // Raspberry
    surface2: '#388E3C', // Green
    surface3: '#009688', // Teal
    backgroundColorInv: '#000000', // Black
    headingColor:  '#C0C6C9', // Pink
    textColor: '#FFFFFF', // Dark gray
    subtextColor: '#887F74', // Blue-gray
    textColorInv: '#FFFFFF', // White
    navBg: '#FFFFFF', // White
    accentPri: '#556B2F', // Olive green
    accentSec: '#556B2F', // Light orange
    textAccent: '#556B2F', // Teal
    stateSuccessBackground: '#4CAF50', // Green
    gradStart: '#556B2F', // Using accentPri as gradStart
    gradStop: '#212121',  // Using bodyBackgroundColor as gradStop
    accentImageBg: '#556B2F', // Matching accentPri
  },

  mechanicalAndFloaty: {
    bodyBackgroundColor: '#F5F5F5', // Light gray
    backgroundColor: '#212121', // Almost black
    surface1: '#E0E0E0', // Lighter gray
    surface2: '#424242', // Dark gray
    surface3: '#BDBDBD', // Medium gray
    backgroundColorInv: '#FFFFFF', // White
    headingColor: '#2979FF', // Bright blue accents
    textColor: '#F5F5F5', // Light gray
    subtextColor: '#9E9E9E', // Gray
    textColorInv: '#212121', // Almost black
    navBg: '#212121', // Almost black
    accentPri: '#448AFF', // Light blue
    accentSec: '#82B1FF', // Lighter blue
    textAccent: '#40C4FF', // Light blue
    stateSuccessBackground: '#4CAF50', // Green
    gradStart: '#82B1FF', // Using accentPri as gradStart
    gradStop: '#212121',  // Using bodyBackgroundColor as gradStop
    accentImageBg: '#448AFF', // Matching accentPri
  },

  pixelIntensity: {
    bodyBackgroundColor: '#000000', // Black
    backgroundColor: '#0D47A1', // Red
    surface1: '#0D47A1', // Blue
    surface2: '#8B0000', // Dark red
    surface3: '#B71C1C', // Darker red
    backgroundColorInv: '#FFFFFF', // White
    headingColor: '#FFFFFF', // White
    textColor: '#FFFFFF', // White
    subtextColor: '#BDBDBD', // Light gray
    textColorInv: '#000000', // Black
    navBg: '#000000', // Black
    accentPri: '#FF0000', // Red
    accentSec: '#0D47A1', // Blue
    textAccent: '#FFC107', // Amber
    stateSuccessBackground: '#4CAF50', // Green
    gradStart: '#0D47A1', // Using accentPri as gradStart
    gradStop: '#000000',  // Using bodyBackgroundColor as gradStop
    accentImageBg: '#FF0000', // Matching accentPri
  },

  gradientPop: {
    bodyBackgroundColor: '#87CEEB', // Sky blue
    backgroundColor: '#FF8A80', // Salmon-pink
    surface1: '#FF9800', // Bright orange
    surface2: '#000000', // Black
    surface3: '#39FF14', // Neon green
    backgroundColorInv: '#FFFFFF', // White
    headingColor: '#000000', // Black
    textColor: '#FFFFFF', // White
    subtextColor: '#BDBDBD', // Light gray
    textColorInv: '#000000', // Black
    navBg: '#87CEEB', // Sky blue
    accentPri: '#FF8A80', // Salmon-pink
    accentSec: '#FF9800', // Bright orange
    textAccent: '#FFC107', // Amber
    stateSuccessBackground: '#4CAF50', // Green
    gradStart: '#FF8A80', // Using accentPri as gradStart
    gradStop: '#FF8A80',  // Using bodyBackgroundColor as gradStop
    accentImageBg: '#FF8A80', // Matching accentPri
  },

  cosmicArtistry: {
    bodyBackgroundColor: '#F5F5F5', // Gray-washed white
    backgroundColor: '#0D3B66', // Space blue
    surface1: '#708090', // Slate gray
    surface2: '#EAEAEA', // Soft gradients
    surface3: '#1A5F7A', // Darker space blue
    backgroundColorInv: '#FFFFFF', // White
    headingColor: '#0D3B66', // Space blue
    textColor: '#333333', // Dark gray
    subtextColor: '#708090', // Slate gray
    textColorInv: '#FFFFFF', // White
    navBg: '#F5F5F5', // Gray-washed white
    accentPri: '#0D3B66', // Space blue
    accentSec: '#708090', // Slate gray
    textAccent: '#4A90E2', // Light blue
    stateSuccessBackground: '#4CAF50', // Green
    gradStart: '#0D3B66', // Using accentPri as gradStart
    gradStop: '#0D3B66',  // Using bodyBackgroundColor as gradStop
    accentImageBg: '#0D3B66', // Matching accentPri
  },

  vibrantButCalm: {
    bodyBackgroundColor: '#E0E0E0', // Creamy-gray
    backgroundColor: '#B71C1C', // Muted red
    surface1: '#FFC0CB', // Pink
    surface2: '#F5F5F5', // Off-white
    surface3: '#D32F2F', // Lighter muted red
    backgroundColorInv: '#FFFFFF', // White
    headingColor: '#B71C1C', // Muted red
    textColor: '#212121', // Almost black
    subtextColor: '#757575', // Gray
    textColorInv: '#FFFFFF', // White
    navBg: '#E0E0E0', // Creamy-gray
    accentPri: '#B71C1C', // Muted red
    accentSec: '#FFC0CB', // Pink
    textAccent: '#FF5252', // Light red
    stateSuccessBackground: '#4CAF50', // Green
    gradStart: '#B71C1C', // Using accentPri as gradStart
    gradStop: '#B71C1C',  // Using bodyBackgroundColor as gradStop
    accentImageBg: '#B71C1C', // Matching accentPri
  },

  livelyAndInviting: {
    bodyBackgroundColor: '#FF69B4', // Candy pink
    backgroundColor: '#ADFF2F', // Green-yellow
    surface1: '#C8A2C8', // Lavender gray
    surface2: '#D2B48C', // Pastel brown
    surface3: '#FF1493', // Deep pink
    backgroundColorInv: '#FFFFFF', // White
    headingColor: '#8B4513', // Saddle brown
    textColor: '#333333', // Dark gray
    subtextColor: '#696969', // Dim gray
    textColorInv: '#FFFFFF', // White
    navBg: '#ADFF2F', // Green-yellow
    accentPri: '#C8A2C8', // Lavender gray
    accentSec: '#D2B48C', // Pastel brown
    textAccent: '#FF1493', // Deep pink
    mixBlendMode: 'color',
    stateSuccessBackground: '#4CAF50', // Green
    gradStart: '#C8A2C8', // Using accentPri as gradStart
    gradStop: '#ADFF2F',  // Using bodyBackgroundColor as gradStop
    accentImageBg: '#C8A2C8', // Matching accentPri
  },

  strikingAndSimple: {
    bodyBackgroundColor: '#2F2F2F', // Smoky black
    backgroundColor: '#2979FF', // Electric blue
    surface1: '#424242', // Dark gray
    surface2: '#82B1FF', // Light blue
    surface3: '#1565C0', // Darker blue
    backgroundColorInv: '#FFFFFF', // White
    headingColor: '#FFFFFF', // White
    textColor: '#FFFFFF', // White
    subtextColor: '#BDBDBD', // Light gray
    textColorInv: '#2F2F2F', // Smoky black
    navBg: '#2F2F2F', // Smoky black
    accentPri: '#2979FF', // Electric blue
    accentSec: '#82B1FF', // Light blue
    textAccent: '#40C4FF', // Light blue
    stateSuccessBackground: '#4CAF50', // Green
    gradStart: '#2979FF', // Using accentPri as gradStart
    gradStop: '#2979FF',  // Using bodyBackgroundColor as gradStop
    accentImageBg: '#2979FF', // Matching accentPri
  },

  redAndLively: {
    bodyBackgroundColor: '#8B0000', // Dark scarlet red
    backgroundColor: '#FF1493', // Dark pink
    surface1: '#D3D3D3', // Light gray
    surface2: '#FF69B4', // Hot pink
    surface3: '#DC143C', // Crimson
    backgroundColorInv: '#FFFFFF', // White
    headingColor: '#FFFFFF', // White
    textColor: '#FFFFFF', // White
    subtextColor: '#D3D3D3', // Light gray
    textColorInv: '#8B0000', // Dark scarlet red
    navBg: '#8B0000', // Dark scarlet red
    accentPri: '#FF1493', // Dark pink
    accentSec: '#FF69B4', // Hot pink
    textAccent: '#FFC0CB', // Pink
    stateSuccessBackground: '#4CAF50', // Green
    gradStart: '#FF1493', // Using accentPri as gradStart
    gradStop: '#FF1493',  // Using bodyBackgroundColor as gradStop
    accentImageBg: '#FF1493', // Matching accentPri
  },

  artsyAndCreative: {
    bodyBackgroundColor: '#EFDFBB', // Dutch white
    backgroundColor: '#DAA520', // Goldenrod
    surface1: '#E34234', // Vermillion
    surface2: '#00008B', // Dark blue
    surface3: '#CD853F', // Peru
    backgroundColorInv: '#FFFFFF', // White
    headingColor: '#00008B', // Dark blue
    textColor: '#333333', // Dark gray
    subtextColor: '#8B4513', // Saddle brown
    textColorInv: '#FFFFFF', // White
    navBg: '#EFDFBB', // Dutch white
    accentPri: '#DAA520', // Goldenrod
    accentSec: '#E34234', // Vermillion
    textAccent: '#00008B', // Dark blue
    stateSuccessBackground: '#4CAF50', // Green
    gradStart: '#DAA520', // Using accentPri as gradStart
    gradStop: '#DAA520',  // Using bodyBackgroundColor as gradStop
    accentImageBg: '#DAA520', // Matching accentPri
  },

  elegantYetApproachable: {
    bodyBackgroundColor: '#FFDAB9', // Skin tones
    backgroundColor: '#1C1C3B', // Dark imperial blue
    surface1: '#9B111E', // Ruby
    surface2: '#E6BE8A', // Lighter skin tone
    surface3: '#2E2E5F', // Lighter imperial blue
    backgroundColorInv: '#FFFFFF', // White
    headingColor: '#9B111E', // Ruby
    textColor: '#FFFFFF', // White
    subtextColor: '#D2B48C', // Tan
    textColorInv: '#1C1C3B', // Dark imperial blue
    navBg: '#1C1C3B', // Dark imperial blue
    accentPri: '#9B111E', // Ruby
    accentSec: '#FFDAB9', // Skin tones
    textAccent: '#FFB6C1', // Light pink
    stateSuccessBackground: '#4CAF50', // Green
    gradStart: '#9B111E', // Using accentPri as gradStart
    gradStop: '#1C1C3B',  // Using bodyBackgroundColor as gradStop
    accentImageBg: '#9B111E', // Matching accentPri
  },

  sleekAndFuturistic: {
    bodyBackgroundColor: '#0F4C81', // Blue sapphire
    backgroundColor: '#2F4F4F', // Gunmetal gray
    surface1: '#E5E4E2', // Platinum
    surface2: '#FFDAB9', // Peach-orange
    surface3: '#D2B48C', // Tan
    backgroundColorInv: '#FFFFFF', // White
    headingColor: '#E5E4E2', // Platinum
    textColor: '#FFFFFF', // White
    subtextColor: '#D2B48C', // Tan
    textColorInv: '#0F4C81', // Blue sapphire
    navBg: '#2F4F4F', // Gunmetal gray
    accentPri: '#0F4C81', // Blue sapphire
    accentSec: '#E5E4E2', // Platinum
    textAccent: '#87CEEB', // Sky blue
    stateSuccessBackground: '#4CAF50', // Green
    gradStart: '#0F4C81', // Using accentPri as gradStart
    gradStop: '#2F4F4F',  // Using bodyBackgroundColor as gradStop
    accentImageBg: '#0F4C81', // Matching accentPri
  },

  innovativeAndAudacious: {
    bodyBackgroundColor: '#1C1C1C', // Dark gray, almost black
    backgroundColor: '#FF5A36', // Portland Orange
    surface1: '#FFEB3B', // Vivid yellow
    surface2: '#00A86B', // Jade
    surface3: '#FF8C69', // Salmon
    backgroundColorInv: '#FFFFFF', // White
    headingColor: '#FFEB3B', // Vivid yellow
    textColor: '#FFFFFF', // White
    subtextColor: '#BDBDBD', // Light gray
    textColorInv: '#1C1C1C', // Dark gray, almost black
    navBg: '#1C1C1C', // Dark gray, almost black
    accentPri: '#FF5A36', // Portland Orange
    accentSec: '#FFEB3B', // Vivid yellow
    textAccent: '#FF8C69', // Salmon
    stateSuccessBackground: '#4CAF50', // Green
    gradStart: '#FF5A36', // Using accentPri as gradStart
    gradStop: '#FF5A36',  // Using bodyBackgroundColor as gradStop
    accentImageBg: '#FF5A36', // Matching accentPri
  },
};
