import type { ThemeValue } from "../../utils/themes/config/default-theme";

/**
 * Props shared by the text-anim-* components.
 * `content` supports the lightweight CMS markup: `__highlight__`, `*italic*`
 * and `![alt](url)` images (rendered or stripped depending on the animation).
 */
export interface TextAnimProps {
  /** The text content to animate. */
  content?: string | null;
  /** Delay in seconds before the animation starts. */
  delay?: number;
  /** Highlight style for emphasised (`__text__`) segments; a theme value such as "background". */
  highlight?: ThemeValue;
  /** Only animate when the element scrolls into view. */
  animateWhenInView?: boolean;
  /** Replay the animation each time the element comes back into view. */
  repeatWhenInView?: boolean;
}

/** Theme alignment value (e.g. "left", "center", "right"). */
export type TextAlign = ThemeValue;
