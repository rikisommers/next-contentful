"use client";
import React, { useEffect } from "react";
import DialogShell, { type DialogBaseProps } from "./dialog-shell";

export type SidePanelSize = "xs" | "sm" | "md" | "lg" | "xl";

/** ATUI's panel widths, for pushing the page aside. */
const WIDTH: Record<SidePanelSize, string> = { xs: "320px", sm: "400px", md: "500px", lg: "600px", xl: "700px" };

export interface SidePanelProps extends DialogBaseProps {
  /** Edge it opens from (ATUI `origin`). Default right. */
  side?: "left" | "right";
  /** Width: xs 320px (default), sm 400, md 500, lg 600, xl 700 (ATUI `size`). */
  size?: SidePanelSize;
  /** Dim and block the page behind it: a modal panel (ATUI `backdrop`). Default off: the page stays usable. */
  backdrop?: boolean;
  /** Stay inside the nearest positioned ancestor instead of the viewport (ATUI `position="absolute"`). Always modeless. */
  contained?: boolean;
  /** Move the page aside while open instead of covering it (the theme editor does). Not with `contained`. */
  push?: boolean;
}

/**
 * A panel at one edge of the page (ATUI `at-side-panel`), for secondary content or forms beside
 * the page. Modeless by default; with `backdrop`, a modal panel.
 * @component
 * @category overlays
 * @example
 * <SidePanel open={open} onClose={() => setOpen(false)} title="Filters" size="sm">…</SidePanel>
 */
export default function SidePanel({ side = "right", size = "xs", backdrop = false, contained = false, push = false, ...props }: SidePanelProps) {
  const modeless = contained || !backdrop;
  const pushing = push && !contained && props.open;

  useEffect(() => {
    if (!pushing) return;
    const body = document.body;
    body.classList.add(`pf-pushed-${side}`);
    body.style.setProperty("--pf-push-width", WIDTH[size]);
    return () => {
      body.classList.remove(`pf-pushed-${side}`);
      body.style.removeProperty("--pf-push-width");
    };
  }, [pushing, side, size]);

  const layout = ["pf-dialog--panel", `pf-dialog--panel-${side}`, `pf-dialog--${size}`, contained ? "pf-dialog--contained" : ""].filter(Boolean).join(" ");
  return <DialogShell {...props} modeless={modeless} layout={layout} />;
}
