"use client";

import { resolveTheme } from './themes/config/default-theme';
import { motionCssVars } from '../lib/tokens/motion';
import { mixHex, readableOn } from './color-contrast';
import { fontStack, SYSTEM_SANS, SYSTEM_SERIF } from './themes/fonts';
import { heroSubtextRow, spanCount } from './themes/config/hero-layouts';
import { heroBackgroundThemes, heroCssGradientThemes, heroTextImageThemes, heroTextPositionThemes, textAlignThemes, textAnimationThemes } from './theme';

/** Anything with `style.setProperty`: an element, or a collector for server rendering. */
export interface StyleTarget {
  style: { setProperty(name: string, value: string): void };
}

type ThemeInput = Parameters<typeof resolveTheme>[0];

/**
 * Apply a theme as CSS custom properties.
 * The theme is merged over DEFAULT_THEME first, so partial themes are safe.
 * @param rawTheme - theme object ({ name, data }), partial, or nothing
 * @param root - target (defaults to <html>)
 */
export const setStyleProperties = (rawTheme?: ThemeInput, root: StyleTarget = document.documentElement) => {
  const theme = resolveTheme(rawTheme);
  const set = (name: string, value: unknown) => root.style.setProperty(name, String(value));

  if (theme && theme.data) {
    // Color properties
    set("--text-highlight", theme.data.textHighlight || "text");
    // The gradient highlight (emphasised words in titles): colours default to the theme's accents.
    const highlightColor = (value: unknown, fallback: string) =>
      typeof value === "string" && /^#[0-9a-f]{3,8}$/i.test(value.trim()) ? value.trim() : fallback;
    set("--text-highlight-grad-start", highlightColor(theme.data.textHighlightGradientStart, "var(--accent-pri)"));
    set("--text-highlight-grad-end", highlightColor(theme.data.textHighlightGradientEnd, "var(--text-accent)"));
    const highlightAngle = Number(theme.data.textHighlightGradientAngle);
    set("--text-highlight-grad-angle", `${Number.isFinite(highlightAngle) ? highlightAngle : 90}deg`);
    set("--text-animation", theme.data.textAnimation || "linesup");
    set("--text-animation-sec", theme.data.textAnimationSec || "linesup");
    set("--page-transition", theme.data.pageTransition || "fade");
    set("--page-width", theme.data.pageWidth || "large");

    // Non-color theme properties
    set("--cursor", theme.data.cursor || "dot");

    // A registry key becomes the family plus a fallback stack; a plain stack is used as given.
    set("--font-family-primary", fontStack(theme.data.fontFamilyPrimary, SYSTEM_SANS));
    set("--font-family-secondary", fontStack(theme.data.fontFamilySecondary, SYSTEM_SERIF));

    set("--font-scale", theme.data.fontScale || 'fluid');
    set("--font-ratio-min", theme.data.fluidFontRatioMin || 1.2);
    set("--font-ratio-max", theme.data.fluidFontRatioMax || 1.25);
    set("--body-text-indent", theme.data.bodyTextIndent || "false");

    // Additional properties
    set("--body-background-color", theme.data.bodyBackgroundColor || "#ffffff");
    set("--background-color", theme.data.backgroundColor || "#ffffff");
    set("--surface1", theme.data.surface1 || "#ffffff");
    set("--surface2", theme.data.surface2 || "#ffffff");
    set("--surface3", theme.data.surface3 || "#ffffff");
    set("--surface-texture", theme.data.surfaceTexture || "color");

    set("--heading-color", theme.data.headingColor || "#000000");
    set("--text-color", theme.data.textColor || "#000000");
    set("--text-accent", theme.data.textAccent || "#000000");

    set("--subtext-color", theme.data.subtextColor || "#000000");
    set("--text-color-inv", theme.data.textColorInv || "#000000");
    set("--nav-bg", theme.data.navBg || "#ffffff");
    set("--accent-pri", theme.data.accentPri || "#000000");
    // Derived text colours, so text stays readable whatever the theme's colours:
    // on the primary accent (primary buttons, selected chips, pressed controls)…
    set("--text-on-accent", readableOn([theme.data.accentPri || "#000000"], [theme.data.textColorInv, theme.data.textColor]));
    // …and the hero title over a CSS gradient (large text: 3:1). The title sits in the middle or
    // lower half (every layout preset), so it's checked against the gradient's midpoint and end.
    set("--hero-text-color", theme.data.heroBackground === "cssgradient"
      ? readableOn([mixHex(theme.data.gradStart, theme.data.gradStop), theme.data.gradStop], [theme.data.textColorInv, theme.data.textColor], 3)
      : "var(--text-color-inv)");
    set("--accent-sec", theme.data.accentSec || "#000000");
    set("--accent-image-bg", theme.data.accentImageBg || "#000000");
    
    set("--grad-start", theme.data.gradStart || "#000000");
    set("--grad-stop", theme.data.gradStop || "#000000");

    // Audio properties
    set("--audio-enabled", theme.data.audioEnabled || "false");
    set("--audio-volume", theme.data.audioVolume || 1);
    set("--audio-init", theme.data.audioInit || "click");
    set("--audio-internal-link-hover", theme.data.audioInternalLinkHover || "click");
    set("--audio-primary-button", theme.data.audioPrimaryButton || "click");
    set("--audio-secondary-button", theme.data.audioSecondaryButton || "click");
    set("--audio-internal-link", theme.data.audioInternalLink || "click");
    set("--audio-external-link", theme.data.audioExternalLink || "click");
    set("--audio-page-transition-start", theme.data.audioPageTransitionStart || "click");
    set("--audio-page-transition-end", theme.data.audioPageTransitionEnd || "click");
    set("--audio-modal-open", theme.data.audioModalOpen || "click");
    set("--audio-modal-close", theme.data.audioModalClose || "click");

    // Navigation properties
    set("--nav-position", theme.data.navPosition || "topCenter");
    set("--nav-style", theme.data.navStyle || "solid");
    set("--nav-theme", theme.data.navTheme || "applause");
    set("--nav-floating", theme.data.navFloating || "false");
    set("--nav-fixed", theme.data.navFixed || "false");
    set("--nav-border", theme.data.navBorder || "none");
    set("--nav-shadow", theme.data.navShadow || "none");
    set("--nav-shadow-color", theme.data.navShadowColor || "#000000");
    set("--nav-shadow-size", theme.data.navShadowSize || "0px");
    set("--nav-label-display", theme.data.navLabelDisplay || "icons");
    // Hero properties
    set("--hero-height", theme.data.heroHeight || 80);
    set("--hero-text-gutter", heroGutter(theme.data.heroGutter)); // not --hero-gutter: the editor writes raw values there
    set("--hero-background", theme.data.heroBackground || heroBackgroundThemes.cssgradient);
    set("--hero-css-gradient", theme.data.heroCssGradient || heroCssGradientThemes.linear);
    set("--hero-css-gradient-angle", theme.data.heroCssGradientAngle ?? 180);
    // Convert joystick x,y values to CSS percentage format
    const radialPosition = theme.data.heroCssGradientRadialPosition;
    let cssRadialPosition;
    if (radialPosition && typeof radialPosition === 'object' && !Array.isArray(radialPosition) && radialPosition.x !== undefined && radialPosition.y !== undefined) {
      cssRadialPosition = `${radialPosition.x}% ${radialPosition.y}%`;
    } else {
      // Fallback to center for legacy values or missing data
      cssRadialPosition = '50% 50%';
    }
    set("--hero-css-gradient-radial-position", cssRadialPosition);
    set("--hero-grad-mid-point", theme.data.heroGradMidPoint || 0.5);
    set("--hero-text-image", theme.data.heroTextImage || heroTextImageThemes.inline);
    // Hero Text Position - Responsive (parse row-col format)
    const parseHeroTextPosition = (position: unknown, defaultPos: string = heroTextPositionThemes[4]) => {
      const pos = typeof position === "string" && position ? position : defaultPos;
      if (!pos || !pos.includes('-')) return { row: 5, col: 5 };
      const [row, col] = pos.split('-').map(Number);
      return { row: (row || 0) + 1, col: (col || 0) + 1 }; // Convert to 1-based for CSS grid
    };

    const heroTextPosSm = parseHeroTextPosition(theme.data.heroTextPositionSm);
    const heroTextPosMd = parseHeroTextPosition(theme.data.heroTextPositionMd);
    const heroTextPosLg = parseHeroTextPosition(theme.data.heroTextPositionLg);
    const heroTextPosXl = parseHeroTextPosition(theme.data.heroTextPositionXl);

    // Grid column/row start positions
    set("--hero-text-col-start-sm", heroTextPosSm.col);
    set("--hero-text-col-start-md", heroTextPosMd.col);
    set("--hero-text-col-start-lg", heroTextPosLg.col);
    set("--hero-text-col-start-xl", heroTextPosXl.col);

    set("--hero-text-row-start-sm", heroTextPosSm.row);
    set("--hero-text-row-start-md", heroTextPosMd.row);
    set("--hero-text-row-start-lg", heroTextPosLg.row);
    set("--hero-text-row-start-xl", heroTextPosXl.row);

    // Hero Subtext Position - Responsive (parse row-col format)
    const heroSubTextPosSm = parseHeroTextPosition(theme.data.heroSubTextPositionSm);
    const heroSubTextPosMd = parseHeroTextPosition(theme.data.heroSubTextPositionMd);
    const heroSubTextPosLg = parseHeroTextPosition(theme.data.heroSubTextPositionLg);
    const heroSubTextPosXl = parseHeroTextPosition(theme.data.heroSubTextPositionXl);

    // Subtext grid column/row start positions
    set("--hero-subtext-col-start-sm", heroSubTextPosSm.col);
    set("--hero-subtext-col-start-md", heroSubTextPosMd.col);
    set("--hero-subtext-col-start-lg", heroSubTextPosLg.col);
    set("--hero-subtext-col-start-xl", heroSubTextPosXl.col);

    // A subtitle placed on the title's cells starts on the row after the title instead.
    const subtextRow = (bp: "Sm" | "Md" | "Lg" | "Xl", title: { row: number; col: number }, sub: { row: number; col: number }) =>
      heroSubtextRow(
        { row: title.row - 1, col: title.col - 1, colSpan: spanCount(theme.data[`heroTextColSpan${bp}`], bp === "Sm" || bp === "Md" ? 4 : 3), rowSpan: spanCount(theme.data[`heroTextRowSpan${bp}`]) },
        { row: sub.row - 1, col: sub.col - 1, colSpan: spanCount(theme.data[`heroSubTextColSpan${bp}`], bp === "Sm" || bp === "Md" ? 4 : 1), rowSpan: spanCount(theme.data[`heroSubTextRowSpan${bp}`]) }
      ) + 1;
    set("--hero-subtext-row-start-sm", subtextRow("Sm", heroTextPosSm, heroSubTextPosSm));
    set("--hero-subtext-row-start-md", subtextRow("Md", heroTextPosMd, heroSubTextPosMd));
    set("--hero-subtext-row-start-lg", subtextRow("Lg", heroTextPosLg, heroSubTextPosLg));
    set("--hero-subtext-row-start-xl", subtextRow("Xl", heroTextPosXl, heroSubTextPosXl));
    // Hero Text Column Span - Responsive
    set("--hero-text-col-span-sm", theme.data.heroTextColSpanSm || 4);
    set("--hero-text-col-span-md", theme.data.heroTextColSpanMd || 4);
    set("--hero-text-col-span-lg", theme.data.heroTextColSpanLg || 3);
    set("--hero-text-col-span-xl", theme.data.heroTextColSpanXl || 3);

    // Hero Text Row Span - Responsive
    set("--hero-text-row-span-sm", theme.data.heroTextRowSpanSm || 1);
    set("--hero-text-row-span-md", theme.data.heroTextRowSpanMd || 1);
    set("--hero-text-row-span-lg", theme.data.heroTextRowSpanLg || 1);
    set("--hero-text-row-span-xl", theme.data.heroTextRowSpanXl || 1);

    // Hero Subtext Column Span - Responsive
    set("--hero-subtext-col-span-sm", theme.data.heroSubTextColSpanSm || 4);
    set("--hero-subtext-col-span-md", theme.data.heroSubTextColSpanMd || 4);
    set("--hero-subtext-col-span-lg", theme.data.heroSubTextColSpanLg || 1);
    set("--hero-subtext-col-span-xl", theme.data.heroSubTextColSpanXl || 1);

    // Hero Subtext Row Span - Responsive
    set("--hero-subtext-row-span-sm", theme.data.heroSubTextRowSpanSm || 1);
    set("--hero-subtext-row-span-md", theme.data.heroSubTextRowSpanMd || 1);
    set("--hero-subtext-row-span-lg", theme.data.heroSubTextRowSpanLg || 1);
    set("--hero-subtext-row-span-xl", theme.data.heroSubTextRowSpanXl || 1);

    // Hero Background Position - Responsive (parse row-col format)
    const heroBgPosSm = parseHeroTextPosition(theme.data.heroBgPositionSm, heroTextPositionThemes[0]);
    const heroBgPosMd = parseHeroTextPosition(theme.data.heroBgPositionMd, heroTextPositionThemes[0]);
    const heroBgPosLg = parseHeroTextPosition(theme.data.heroBgPositionLg, heroTextPositionThemes[0]);
    const heroBgPosXl = parseHeroTextPosition(theme.data.heroBgPositionXl, heroTextPositionThemes[0]);

    // Background grid column/row start positions
    set("--hero-bg-col-start-sm", heroBgPosSm.col);
    set("--hero-bg-col-start-md", heroBgPosMd.col);
    set("--hero-bg-col-start-lg", heroBgPosLg.col);
    set("--hero-bg-col-start-xl", heroBgPosXl.col);

    set("--hero-bg-row-start-sm", heroBgPosSm.row);
    set("--hero-bg-row-start-md", heroBgPosMd.row);
    set("--hero-bg-row-start-lg", heroBgPosLg.row);
    set("--hero-bg-row-start-xl", heroBgPosXl.row);

    // Hero Background Column Span - Responsive
    set("--hero-bg-col-span-sm", theme.data.heroBgColSpanSm || 12);
    set("--hero-bg-col-span-md", theme.data.heroBgColSpanMd || 12);
    set("--hero-bg-col-span-lg", theme.data.heroBgColSpanLg || 12);
    set("--hero-bg-col-span-xl", theme.data.heroBgColSpanXl || 12);

    // Hero Background Row Span - Responsive
    set("--hero-bg-row-span-sm", theme.data.heroBgRowSpanSm || 5);
    set("--hero-bg-row-span-md", theme.data.heroBgRowSpanMd || 5);
    set("--hero-bg-row-span-lg", theme.data.heroBgRowSpanLg || 5);
    set("--hero-bg-row-span-xl", theme.data.heroBgRowSpanXl || 5);
    set("--hero-text-align", theme.data.heroTextAlign || textAlignThemes.center);
    set("--hero-subtext-align", theme.data.heroSubTextAlign || textAlignThemes.center);
    set("--text-animation", theme.data.textAnimation || textAnimationThemes.navigators);
    set("--text-animation-sec", theme.data.textAnimation || textAnimationThemes.navigators);

    // Grid properties
    set("--card-layout", theme.data.cardLayout || "default");
    set("--card-aspect-ratio", theme.data.cardAspectRatio || "auto");
    set("--card-hover", theme.data.cardHover || "none");
    set("--grid-primary", theme.data.gridPrimary || "gridPrimary");
    set("--grid-secondary", theme.data.gridSecondary || "gridSecondary");
    set("--grid-columns-sm", theme.data.gridColumnsSm || 2);
    set("--grid-columns-md", theme.data.gridColumnsMd || 3);
    set("--grid-columns-lg", theme.data.gridColumnsLg || 4);
    set("--grid-columns-xl", theme.data.gridColumnsXl || 6);
    set("--grid-gap", theme.data.gridGap || "md");

    // Image properties
    set("--image-parallax", theme.data.imageParallax || false);
    set("--image-mix-blend-mode", theme.data.imageMixBlendMode || "normal");
    set("--image-texture", theme.data.imageTexture || "none");
    set("--image-texture-contrast", theme.data.imageTextureContrast || "100%");
    set("--image-texture-brightness", theme.data.imageTextureBrightness || "100%");

    // Shader type property
    set("--shader-type", theme.data.shaderType || "watercolor");
    set("--shader-mesh", theme.data.shaderMesh || false);
    // Halftone effect properties
    set("--halftone-size", theme.data.halftoneSize || 8.0);
    set("--halftone-shape", theme.data.halftoneShape || "circle");
    set("--halftone-invert", theme.data.halftoneInvert ? "true" : "false");
    set("--dot-scale", theme.data.dotScale || 0.6);
  }

  // Motion tokens (lib/tokens/motion): the same easings and durations as the JS animations.
  for (const [name, value] of Object.entries(motionCssVars())) set(name, value);
};

/**
 * Compute the CSS custom properties for a theme without touching the DOM.
 * Used to server-render the theme so the first paint is already themed.
 * @param {any} [theme]
 * @returns {Record<string, string>}
 */

/** The hero's inline gutter: the theme's vw value clamped to 1rem-6rem, or none for 0. */
export const heroGutter = (value: unknown): string => {
  const n = typeof value === "number" ? value : typeof value === "string" && value.trim() !== "" ? Number(value) : 5;
  if (!Number.isFinite(n)) return "clamp(1rem, 5vw, 6rem)";
  return n <= 0 ? "0px" : `clamp(1rem, ${n}vw, 6rem)`;
};

export const getThemeCssVars = (theme?: ThemeInput): Record<string, string> => {
  const vars: Record<string, string> = {};
  setStyleProperties(theme, {
    style: { setProperty: (name, value) => { vars[name] = value; } },
  });
  return vars;
};

/** Serialise a theme to a `:root{...}` rule. */
export const getThemeCssText = (theme?: ThemeInput) =>
  `:root{${Object.entries(getThemeCssVars(theme))
    .map(([name, value]) => `${name}:${value.replace(/[<>{};]/g, '')}`)
    .join(';')}}`;

/**
 * Utility function to get Tailwind justify classes based on text alignment
 * @param {string} align - Text alignment value ('left', 'center', 'right', 'split')
 * @returns {string} Corresponding Tailwind justify class
 */
export const getJustifyClass = (align?: string): string => {
  switch (align) {
    case "left":
      return "justify-start";
    case "center":
      return "justify-center";
    case "right":
      return "justify-end";
    case "split":
      return "justify-between";
    default:
      return "justify-start";
  }
};

/**
 * Utility function to get Tailwind text alignment classes
 * @param {string} align - Text alignment value ('left', 'center', 'right')
 * @returns {string} Corresponding Tailwind text alignment class
 */
export const getTextAlignClass = (align?: string): string => {
  switch (align) {
    case "left":
      return "text-left";
    case "center":
      return "text-center";
    case "right":
      return "text-right";
    default:
      return "text-left";
  }
};

/**
 * Utility function to get Tailwind items alignment classes
 * @param {string} align - Items alignment value ('start', 'center', 'end', 'stretch')
 * @returns {string} Corresponding Tailwind items alignment class
 */
export const getItemsAlignClass = (align?: string): string => {
  switch (align) {
    case "start":
      return "items-start";
    case "center":
      return "items-center";
    case "end":
      return "items-end";
    case "stretch":
      return "items-stretch";
    default:
      return "items-start";
  }
};

/**
 * Utility function to get Tailwind grid position classes from position string
 * @param {string} position - Position string in format "row-col" (e.g., "1-2")
 * @param {Object} options - Additional options for responsive classes
 * @returns {string} Corresponding Tailwind grid position classes
 */
export interface GridPositionOptions {
  colSpanDefault?: number;
  colSpanLg?: number;
  /** Extra classes appended as is. */
  responsive?: string;
  /** Self-alignment class; defaults to `self-end`. */
  alignment?: string;
}

type Breakpoint = 'sm' | 'md' | 'lg' | 'xl';

export const getGridPositionClass = (position?: string, options: GridPositionOptions = {}): string => {
  // position is a string like '1-2'
  if (!position || typeof position !== "string" || !position.includes("-")) {
    return "";
  }
  
  const [row, col] = position.split("-").map(Number);
  if (isNaN(row) || isNaN(col)) return "";
  
  // Use predefined classes with !important to override conflicting styles
  const rowClasses: Record<number, string> = {
    0: "!row-start-1",
    1: "!row-start-2",
    2: "!row-start-3", 
    3: "!row-start-4",
    4: "!row-start-5",
    5: "!row-start-6",
    6: "!row-start-7",
    7: "!row-start-8",
    8: "!row-start-9",
    9: "!row-start-10",
    10: "!row-start-11",
    11: "!row-start-12",
  };
  
  const colClasses: Record<number, string> = {
    0: "!col-start-1",
    1: "!col-start-2",
    2: "!col-start-3", 
    3: "!col-start-4",
    4: "!col-start-5",
    5: "!col-start-6",
    6: "!col-start-7",
    7: "!col-start-8",
    8: "!col-start-9",
    9: "!col-start-10",
    10: "!col-start-11",
    11: "!col-start-12",
  };

  // Column span classes
  const colSpanClasses: Record<number, string> = {
    1: "col-span-1",
    2: "col-span-2",
    3: "col-span-3",
    4: "col-span-4",
    5: "col-span-5",
    6: "col-span-6",
    7: "col-span-7",
    8: "col-span-8",
    9: "col-span-9",
    10: "col-span-10",
    11: "col-span-11",
    12: "col-span-12",
  };

  // Use consistent predefined classes - they should all exist in our mapping
  const rowClass = rowClasses[row] || '';
  const colClass = colClasses[col] || '';
  
  // If classes don't exist in mapping, log an error
  if (row >= 0 && row <= 11 && !rowClasses[row]) {
    console.error(`Missing row class for row ${row}`);
  }
  if (col >= 0 && col <= 11 && !colClasses[col]) {
    console.error(`Missing col class for col ${col}`);
  }

  // Add responsive column spans if provided
  let colSpanClass = "";
  if (options.colSpanDefault && colSpanClasses[options.colSpanDefault]) {
    colSpanClass += colSpanClasses[options.colSpanDefault];
  }
  if (options.colSpanLg && colSpanClasses[options.colSpanLg]) {
    if (colSpanClass) colSpanClass += " ";
    colSpanClass += `lg:col-span-${options.colSpanLg}`;
  }


  // By default, avoid adding any col-span classes that can conflict with grid-cols count
  const responsiveClasses = options.responsive ?? ``;
  // Keep a sensible default alignment
  const alignment = options.alignment ?? "self-end";

  const finalResult = `${rowClass} ${colClass} ${colSpanClass} ${responsiveClasses} ${alignment}`.trim();
  
  return finalResult;
};

/**
 * Enhanced responsive grid position class generator
 * Follows Tailwind's mobile-first approach: base classes for smallest screen, then responsive overrides
 * @param {Object} positions - Responsive position values { sm, md, lg, xl }
 * @param {Object} colSpans - Responsive column span values { sm, md, lg, xl }
 * @returns {string} Complete responsive grid classes
 */
export const getResponsiveGridPositionClass = (
  positions: Partial<Record<Breakpoint, string>> = {},
  colSpans: Partial<Record<Breakpoint, number>> = {}
): string => {
  const rowClasses: Record<number, string> = {
    0: "row-start-1", 1: "row-start-2", 2: "row-start-3", 3: "row-start-4",
    4: "row-start-5", 5: "row-start-6", 6: "row-start-7", 7: "row-start-8",
    8: "row-start-9", 9: "row-start-10", 10: "row-start-11", 11: "row-start-12",
  };

  const colClasses: Record<number, string> = {
    0: "col-start-1", 1: "col-start-2", 2: "col-start-3", 3: "col-start-4",
    4: "col-start-5", 5: "col-start-6", 6: "col-start-7", 7: "col-start-8",
    8: "col-start-9", 9: "col-start-10", 10: "col-start-11", 11: "col-start-12",
  };

  const colSpanClasses: Record<number, string> = {
    1: "col-span-1", 2: "col-span-2", 3: "col-span-3", 4: "col-span-4",
    5: "col-span-5", 6: "col-span-6", 7: "col-span-7", 8: "col-span-8",
    9: "col-span-9", 10: "col-span-10", 11: "col-span-11", 12: "col-span-12",
  };

  const parsePosition = (position?: string) => {
    if (!position || typeof position !== "string" || !position.includes("-")) {
      return { row: 0, col: 0 };
    }
    const [row, col] = position.split("-").map(Number);
    return { row: row || 0, col: col || 0 };
  };

  const generateBreakpointClasses = (breakpoint: Breakpoint, position?: string, colSpan?: number): string[] => {
    if (!position && !colSpan) return [];

    const { row, col } = parsePosition(position);
    // Mobile-first: sm has no prefix (base classes), larger breakpoints get prefixes
    const prefix = breakpoint === 'sm' ? '' : `${breakpoint}:`;

    const classes: string[] = [];
    if (position && rowClasses[row]) classes.push(`${prefix}${rowClasses[row]}`);
    if (position && colClasses[col]) classes.push(`${prefix}${colClasses[col]}`);
    if (colSpan && colSpanClasses[colSpan]) classes.push(`${prefix}${colSpanClasses[colSpan]}`);

    return classes;
  };

  const allClasses: string[] = [];

  // Generate classes in mobile-first order: sm (base), then md, lg, xl (overrides)
  const breakpoints: Breakpoint[] = ['sm', 'md', 'lg', 'xl'];
  breakpoints.forEach(bp => {
    const bpClasses = generateBreakpointClasses(bp, positions[bp], colSpans[bp]);
    allClasses.push(...bpClasses);
  });

  return allClasses.join(' ');
};

/**
 * Generate a unique CSS class name for responsive grid positioning
 * @param {string} elementType - Type of element ('text', 'subtext', 'bg')
 * @returns {string} CSS class name for responsive grid positioning
 */
export const getResponsiveGridCSSVars = (elementType: string): string => {
  return `hero-${elementType}-responsive-grid`;
};

/**
 * Generate CSS styles for responsive grid positioning using CSS variables
 * @param {string} elementType - Type of element ('text', 'subtext', 'bg')
 * @returns {string} CSS styles for responsive grid positioning
 */
export const generateResponsiveGridCSS = (elementType: string): string => {
  return `
    .hero-${elementType}-responsive-grid {
      grid-column-start: var(--hero-${elementType}-col-start-sm);
      grid-row-start: var(--hero-${elementType}-row-start-sm);
      grid-column-end: span var(--hero-${elementType}-col-span-sm);
      grid-row-end: span var(--hero-${elementType}-row-span-sm);
    }

    @media (min-width: 768px) {
      .hero-${elementType}-responsive-grid {
        grid-column-start: var(--hero-${elementType}-col-start-md);
        grid-row-start: var(--hero-${elementType}-row-start-md);
        grid-column-end: span var(--hero-${elementType}-col-span-md);
        grid-row-end: span var(--hero-${elementType}-row-span-md);
      }
    }

    @media (min-width: 1024px) {
      .hero-${elementType}-responsive-grid {
        grid-column-start: var(--hero-${elementType}-col-start-lg);
        grid-row-start: var(--hero-${elementType}-row-start-lg);
        grid-column-end: span var(--hero-${elementType}-col-span-lg);
        grid-row-end: span var(--hero-${elementType}-row-span-lg);
      }
    }

    @media (min-width: 1280px) {
      .hero-${elementType}-responsive-grid {
        grid-column-start: var(--hero-${elementType}-col-start-xl);
        grid-row-start: var(--hero-${elementType}-row-start-xl);
        grid-column-end: span var(--hero-${elementType}-col-span-xl);
        grid-row-end: span var(--hero-${elementType}-row-span-xl);
      }
    }
  `;
}; 