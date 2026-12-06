/**
 * Design tokens for other projects: the site's theme (colours, fonts, type scale)
 * plus motion, as CSS custom properties or W3C Design Tokens (DTCG) JSON.
 * Served at /tokens.css and /tokens.json from the theme set in Contentful.
 * @module lib/tokens
 */

import { getThemeCssVars } from "../../utils/styleUtils";
import { easing, duration, motionCssVars } from "./motion";

export * from "./motion";

type ThemeInput = Parameters<typeof getThemeCssVars>[0];

/** The visual part of the theme, by CSS variable. Behaviour (nav layout, audio, cursor) stays in the site. */
export const TOKEN_GROUPS = {
  color: [
    "--body-background-color",
    "--background-color",
    "--surface1",
    "--surface2",
    "--surface3",
    "--heading-color",
    "--text-color",
    "--text-accent",
    "--subtext-color",
    "--text-color-inv",
    "--nav-bg",
    "--nav-shadow-color",
    "--accent-pri",
    "--accent-sec",
    "--accent-image-bg",
    "--grad-start",
    "--grad-stop",
  ],
  fontFamily: ["--font-family-primary", "--font-family-secondary"],
  number: ["--font-ratio-min", "--font-ratio-max"],
} as const;

/** Values some themes hold where a colour belongs; they aren't valid CSS, so they're left out. */
const PLACEHOLDERS = new Set(["default", "none", ""]);

/** The theme's visual tokens and motion tokens as CSS custom properties. */
export function tokenCssVars(theme?: ThemeInput): Record<string, string> {
  const all = getThemeCssVars(theme);
  const vars: Record<string, string> = {};
  for (const names of Object.values(TOKEN_GROUPS)) {
    for (const name of names) if (all[name] !== undefined && !PLACEHOLDERS.has(all[name])) vars[name] = all[name];
  }
  return { ...vars, ...motionCssVars() };
}

const safe = (value: string) => value.replace(/[<>{};]/g, "");

/** A stylesheet: the tokens on `:root`, with durations at 0 for visitors who prefer reduced motion. */
export function tokensCss(theme?: ThemeInput): string {
  const vars = tokenCssVars(theme);
  const lines = Object.entries(vars).map(([name, value]) => `  ${name}: ${safe(value)};`);
  const reduced = Object.keys(vars)
    .filter((name) => name.startsWith("--duration-"))
    .map((name) => `    ${name}: 0ms;`);
  return `:root {\n${lines.join("\n")}\n}\n\n@media (prefers-reduced-motion: reduce) {\n  :root {\n${reduced.join("\n")}\n  }\n}\n`;
}

/** A DTCG colour value from hex (#rgb, #rgba, #rrggbb, #rrggbbaa); anything else is left out. */
export function dtcgColor(value: string): { colorSpace: "srgb"; components: number[]; alpha?: number; hex: string } | null {
  const match = value.trim().match(/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i);
  if (!match) return null;
  let hex = match[1].toLowerCase();
  if (hex.length <= 4) hex = [...hex].map((c) => c + c).join("");
  const channel = (i: number) => parseInt(hex.slice(i, i + 2), 16) / 255;
  const round = (n: number) => Math.round(n * 1000) / 1000;
  const color: { colorSpace: "srgb"; components: number[]; alpha?: number; hex: string } = {
    colorSpace: "srgb",
    components: [0, 2, 4].map((i) => round(channel(i))),
    hex: `#${hex.slice(0, 6)}`,
  };
  if (hex.length === 8) color.alpha = round(channel(6));
  return color;
}

type Token = { $type: string; $value: unknown };
type Group = Record<string, Token>;

/** The tokens as W3C Design Tokens (DTCG 2025.10), for Style Dictionary, Figma plugins and other tools. */
export function tokensJson(theme?: ThemeInput): Record<string, Group> {
  const all = getThemeCssVars(theme);
  const name = (cssVar: string) => cssVar.replace(/^--/, "");

  const color: Group = {};
  for (const cssVar of TOKEN_GROUPS.color) {
    const value = all[cssVar] && dtcgColor(all[cssVar]);
    if (value) color[name(cssVar)] = { $type: "color", $value: value };
  }

  const fontFamily: Group = {};
  for (const cssVar of TOKEN_GROUPS.fontFamily) {
    if (all[cssVar]) {
      const families = all[cssVar].split(",").map((f) => f.trim().replace(/^["']|["']$/g, "")).filter(Boolean);
      fontFamily[name(cssVar).replace(/^font-family-/, "")] = { $type: "fontFamily", $value: families };
    }
  }

  const typeScale: Group = {};
  for (const cssVar of TOKEN_GROUPS.number) {
    const value = Number(all[cssVar]);
    if (Number.isFinite(value)) typeScale[name(cssVar)] = { $type: "number", $value: value };
  }

  const ease: Group = {};
  for (const [key, curve] of Object.entries(easing)) ease[key] = { $type: "cubicBezier", $value: [...curve] };

  const time: Group = {};
  for (const [key, seconds] of Object.entries(duration)) {
    time[key] = { $type: "duration", $value: { value: Math.round(seconds * 1000), unit: "ms" } };
  }

  return { color, fontFamily, typeScale, easing: ease, duration: time };
}
