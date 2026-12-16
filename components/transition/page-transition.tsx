import { ViewTransition, type ReactNode } from "react";
import { useThemeContext } from "../context/themeContext";
import { isEnabled } from "../../lib/flags";

/** The theme's page transitions, each a view transition class in styles/page-transitions.css. */
export const PAGE_TRANSITIONS = ["fade", "wipe", "tilt", "tiltandwipe"] as const;
export type PageTransitionName = (typeof PAGE_TRANSITIONS)[number];

/** The class for a theme's `pageTransition` value, or "none" (no transition, or one that's gone). */
export function pageTransitionClass(value: unknown): `page-${PageTransitionName}` | "none" {
  const name = String(value ?? "").replace(/\s+/g, "").toLowerCase();
  return (PAGE_TRANSITIONS as readonly string[]).includes(name) ? `page-${name as PageTransitionName}` : "none";
}

/**
 * Animates route changes with a view transition. Next renders each route change inside a React
 * transition; the boundary is keyed by the route, so the old page's boundary exits and the new
 * one's enters in that commit, and the CSS for the class animates the two snapshots. Updates are
 * off: Next re-renders the same route once after hydration (in a transition too), and that must
 * not animate. The navigation sits outside the boundary and stays put; reduced motion is handled
 * in the CSS.
 */
export default function PageTransition({ route, children }: { route: string; children: ReactNode }) {
  const { currentTheme } = useThemeContext();
  const animation = isEnabled("transitions") ? pageTransitionClass(currentTheme.data.pageTransition) : "none";
  return (
    <ViewTransition key={route} enter={animation} exit={animation} update="none" default="none">
      {children}
    </ViewTransition>
  );
}
