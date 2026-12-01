import type { ColorPalettes } from './types';

/** Studio Ghibli and anime. */
export const animePalettes: ColorPalettes = {
  spiritedAway: {
    bodyBackgroundColor: '#E6D7B9', // Light sand color from the bathhouse
    backgroundColor: '#B9D7E6', // Soft sky blue from daytime scenes
    surface1: '#D1E8E2', // Pale teal from Haku's dragon form
    surface2: '#F1D4B3', // Warm light from lanterns
    surface3: '#E6C2C2', // Soft pink from Chihiro's clothes
    backgroundColorInv: '#1E434C', // Deep teal from night scenes
    headingColor: '#9B1B30', // Rich red from Yubaba's dress
    textColor: '#4A4737', // Earthy brown from wooden structures
    subtextColor: '#7A8C85', // Muted green from forest scenes
    textColorInv: '#F0EAD6', // Cream color from paper
    navBg: '#CDE6F5', // Light blue from sky scenes
    accentPri: '#8A9A5B', // Moss green from forest spirits
    accentSec: '#D4AF37', // Gold from the bathhouse details
    textAccent: '#7B3F00', // Rich brown from Kamaji's skin
    stateSuccessBackground: '#98D98E', // Soft green from grassy areas
    gradStart: '#D4AF37', // Using accentSec as gradStart
    gradStop: '#B9D7E6',  // Using bodyBackgroundColor as gradStop
    accentImageBg: '#D4AF37', // Matching accentPri
  },

  myNeighborTotoro: {
    bodyBackgroundColor: '#E8F3E8', // Soft green from forest scenes
    backgroundColor: '#B5D8E6', // Light blue from sky scenes
    surface1: '#F3E8E8', // Pale pink from Mei's dress
    surface2: '#E6DFC8', // Light beige from Totoro's fur
    surface3: '#D1E8D1', // Pastel green from leaves
    backgroundColorInv: '#4C3228', // Dark brown from tree trunks
    headingColor: '#7BA05B', // Leaf green from forest canopy
    textColor: '#4F4A45', // Warm gray from house interiors
    subtextColor: '#8E9B97', // Muted teal from rainy scenes
    textColorInv: '#F4F1E0', // Cream color from clouds
    navBg: '#D6E6F2', // Soft blue from rainy skies
    accentPri: '#9ED2C6', // Teal from the Cat Bus
    accentSec: '#FAE03C', // Bright yellow from Mei's hat
    textAccent: '#A52A2A', // Reddish-brown from Satsuki's hair
    stateSuccessBackground: '#98FB98', // Pale green from grass
    gradStart: '#FAE03C', // Using accentSec as gradStart
    gradStop: '#B5D8E6',  // Using bodyBackgroundColor as gradStop
    accentImageBg: '#9ED2C6', // Matching accentPri

  },

  howlsMovingCastle: {
    bodyBackgroundColor: '#F0E6D2', // Soft beige from castle exterior
    backgroundColor: '#D6E6F2', // Light blue from sky scenes
    surface1: '#E6D2D2', // Pale pink from Sophie's dress
    surface2: '#D2E6D6', // Light green from meadow scenes
    surface3: '#E6E6D2', // Pale yellow from Howl's hair
    backgroundColorInv: '#4A4E69', // Deep blue-gray from night scenes
    headingColor: '#8E6C88', // Muted purple from Howl's jacket
    textColor: '#5D5C61', // Charcoal gray from castle interiors
    subtextColor: '#7D8491', // Cool gray from cloudy scenes
    textColorInv: '#F7F9F9', // Off-white from steam
    navBg: '#E6F2D6', // Pale green from countryside scenes
    accentPri: '#7FB7BE', // Teal from Calcifer
    accentSec: '#FDFD96', // Light yellow from magic spells
    textAccent: '#D64161', // Pink-red from Howl's pendant
    stateSuccessBackground: '#90EE90', // Light green from grassy hills
    gradStart: '#FDFD96', // Using accentSec as gradStart
    gradStop: '#D6E6F2',  // Using bodyBackgroundColor as gradStop
    accentImageBg: '#7FB7BE', // Matching accentPri
  },

  sakuraBreeze: {
    bodyBackgroundColor: '#FFF0F5', // Light pink
    backgroundColor: '#FFE4E1', // Misty rose
    surface1: '#FFF5EE', // Seashell
    surface2: '#F0FFF0', // Honeydew
    surface3: '#F0FFFF', // Azure
    backgroundColorInv: '#4B0082', // Indigo
    headingColor: '#DB7093', // Pale violet red
    textColor: '#696969', // Dim gray
    subtextColor: '#A9A9A9', // Dark gray
    textColorInv: '#FFFFFF', // White
    navBg: '#E6E6FA', // Lavender
    accentPri: '#DDA0DD', // Plum
    accentSec: '#98FB98', // Pale green
    textAccent: '#20B2AA', // Light sea green
    stateSuccessBackground: '#90EE90', // Light green
    gradStart: '#DDA0DD', // Using accentPri as gradStart
    gradStop: '#FFE4E1',  // Using bodyBackgroundColor as gradStop
    accentImageBg: '#DDA0DD', // Matching accentPri
  },

  zenGarden: {
    bodyBackgroundColor: '#F5F5F5', // White smoke
    backgroundColor: '#E0F0E0', // Light mint
    surface1: '#F0F8FF', // Alice blue
    surface2: '#F5FFFA', // Mint cream
    surface3: '#F0FFF0', // Honeydew
    backgroundColorInv: '#2F4F4F', // Dark slate gray
    headingColor: '#556B2F', // Dark olive green
    textColor: '#696969', // Dim gray
    subtextColor: '#808080', // Gray
    textColorInv: '#FFFFFF', // White
    navBg: '#E6E6FA', // Lavender
    accentPri: '#6B8E23', // Olive drab
    accentSec: '#7FFFD4', // Aquamarine
    textAccent: '#4682B4', // Steel blue
    stateSuccessBackground: '#98FB98', // Pale green
    gradStart: '#6B8E23', // Using accentPri as gradStart
    gradStop: '#E0F0E0',  // Using bodyBackgroundColor as gradStop
    accentImageBg: '#4D7EA8', // Matching accentPri

  },

  pastelAnime: {
    bodyBackgroundColor: '#FAFAFA', // Near white
    backgroundColor: '#FFE4E1', // Misty rose
    surface1: '#E6E6FA', // Lavender
    surface2: '#F0E6FF', // Light pastel purple
    surface3: '#FFE4B5', // Moccasin
    backgroundColorInv: '#4B0082', // Indigo
    headingColor: '#DDA0DD', // Plum
    textColor: '#708090', // Slate gray
    subtextColor: '#A9A9A9', // Dark gray
    textColorInv: '#FFFFFF', // White
    navBg: '#F0FFF0', // Honeydew
    accentPri: '#87CEFA', // Light sky blue
    accentSec: '#98FB98', // Pale green
    textAccent: '#FF69B4', // Hot pink
    stateSuccessBackground: '#90EE90', // Light green
    gradStart: '#87CEFA', // Using accentPri as gradStart
    gradStop: '#FFE4E1',  // Using bodyBackgroundColor as gradStop
    accentImageBg: '#4D7EA8', // Matching accentPri

  },

  deathNote: {
    bodyBackgroundColor: '#1A1A1A', // Dark gray background
    backgroundColor: '#2C2C2C', // Slightly lighter gray
    surface1: '#3D3D3D', // Medium gray
    surface2: '#4F4F4F', // Light gray
    surface3: '#616161', // Lighter gray
    backgroundColorInv: '#F0F0F0', // Off-white
    headingColor: '#C41E3A', // Blood red for headings
    textColor: '#D3D3D3', // Light gray text
    subtextColor: '#A9A9A9', // Dark gray subtext
    textColorInv: '#1A1A1A', // Dark gray on light background
    navBg: '#2C2C2C', // Same as backgroundColor
    accentPri: '#C41E3A', // Blood red primary accent
    accentSec: '#4B0082', // Indigo secondary accent
    textAccent: '#FFD700', // Gold for text accents
    stateSuccessBackground: '#006400', // Dark green for success states
    gradStart: '#C41E3A', // Using accentPri as gradStart
    gradStop: '#2C2C2C',  // Using bodyBackgroundColor as gradStop
    accentImageBg: '#4D7EA8', // Matching accentPri

  },

  attackOnTitan: {
    bodyBackgroundColor: '#2B2B2B', // Dark gray background
    backgroundColor: '#3C3C3C', // Slightly lighter gray
    surface1: '#4D4D4D', // Medium gray
    surface2: '#5E5E5E', // Light gray
    surface3: '#6F6F6F', // Lighter gray
    backgroundColorInv: '#E0E0E0', // Light gray
    headingColor: '#8B4513', // Saddle brown for headings
    textColor: '#D2B48C', // Tan text color
    subtextColor: '#A0522D', // Sienna subtext
    textColorInv: '#2B2B2B', // Dark gray on light background
    navBg: '#3C3C3C', // Same as backgroundColor
    accentPri: '#8B4513', // Saddle brown primary accent
    accentSec: '#D2691E', // Chocolate secondary accent
    textAccent: '#F4A460', // Sandy brown for text accents
    stateSuccessBackground: '#556B2F', // Dark olive green for success states
    gradStart: '#8B4513', // Using accentPri as gradStart
    gradStop: '#3C3C3C',  // Using bodyBackgroundColor as gradStop
    accentImageBg: '#4D7EA8', // Matching accentPri

  },
  tokyoGhoul: {
    bodyBackgroundColor: '#1C1C1C', // Very dark gray background
    backgroundColor: '#2D2D2D', // Dark gray
    surface1: '#3E3E3E', // Medium gray
    surface2: '#4F4F4F', // Light gray
    surface3: '#606060', // Lighter gray
    backgroundColorInv: '#E6E6E6', // Very light gray
    headingColor: '#DC143C', // Crimson for headings
    textColor: '#C0C0C0', // Silver text color
    subtextColor: '#A9A9A9', // Dark gray subtext
    textColorInv: '#1C1C1C', // Very dark gray on light background
    navBg: '#2D2D2D', // Same as backgroundColor
    accentPri: '#DC143C', // Crimson primary accent
    accentSec: '#8B0000', // Dark red secondary accent
    textAccent: '#00CED1', // Dark turquoise for text accents
    stateSuccessBackground: '#2E8B57', // Sea green for success states
    gradStart: '#DC143C', // Using accentPri as gradStart
    gradStop: '#2D2D2D',  // Using bodyBackgroundColor as gradStop
    accentImageBg: '#4D7EA8', // Matching accentPri

  },
};
