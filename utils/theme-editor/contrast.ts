/** WCAG contrast pairs for the theme editor's colour inputs. */

/**
 * Maps color keys to their contrast-pair background/foreground for WCAG checking
 * Returns the hex color that should be checked against, or null if no pairing
 */
export const getContrastPair = (
  colorKey: string,
  theme?: { data?: Record<string, unknown> } | null
): string | null => {
  const data = theme?.data;
  if (!data) return null;

  const textToBackground: Record<string, string | null> = {
    textColor: 'backgroundColor',
    headingColor: 'backgroundColor',
    subtextColor: 'backgroundColor',
    textAccent: 'backgroundColor',
    textColorInv: 'backgroundColorInv',
    accentPri: 'backgroundColor',
    accentSec: 'backgroundColor',
    navBg: null, // no automatic pair
  };

  const backgroundToText: Record<string, string> = {
    backgroundColor: 'textColor',
    backgroundColorInv: 'textColorInv',
    bodyBackgroundColor: 'textColor',
    surface1: 'textColor',
    surface2: 'textColor',
    surface3: 'textColor',
  };

  if (textToBackground[colorKey] !== undefined) {
    const pair = textToBackground[colorKey];
    return pair ? ((data[pair] as string | undefined) ?? null) : null;
  }
  if (backgroundToText[colorKey]) {
    return (data[backgroundToText[colorKey]] as string | undefined) ?? null;
  }
  return null;
};

/** Returns a human-readable label for the contrast pair */
export const getContrastLabel = (colorKey: string): string | null => {
  const labels: Record<string, string> = {
    textColor: 'text on background',
    headingColor: 'headings on background',
    subtextColor: 'subtext on background',
    textAccent: 'accent text on background',
    textColorInv: 'text on inverted background',
    accentPri: 'accent on background',
    accentSec: 'secondary accent on background',
    backgroundColor: 'background behind text',
    backgroundColorInv: 'inverted background behind text',
    bodyBackgroundColor: 'body background behind text',
    surface1: 'surface behind text',
    surface2: 'surface behind text',
    surface3: 'surface behind text',
  };
  return labels[colorKey] || null;
};
