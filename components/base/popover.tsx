"use client";
import React, { useEffect, useId } from "react";

export type PopoverPlacement = "top" | "right" | "bottom" | "left";

interface PopoverProps {
  /** The button's accessible name. */
  label: string;
  /** What the button shows (an icon or a dot); `label` names it. */
  trigger: React.ReactNode;
  /** The popover's content. */
  children: React.ReactNode;
  /** Also open while a mouse or pen rests on the button. */
  hover?: boolean;
  placement?: PopoverPlacement;
  className?: string;
}

/**
 * A button that shows a small panel beside it: a native popover (`popover` and `popovertarget`).
 * The browser opens and closes it (click, Enter, Esc, a click outside) and CSS anchor positioning
 * places it (elements/components/pf-overlays.css), before any JavaScript. `<pf-popover>` adds
 * opening on hover and places it in browsers without anchor positioning.
 */
export default function Popover({ label, trigger, children, hover = false, placement = "right", className }: PopoverProps) {
  const id = `pf-pop-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;

  useEffect(() => {
    import("../../elements/components/pf-popover");
  }, []);

  return (
    <pf-popover hover={hover || undefined} placement={placement} style={{ "--pf-anchor": `--${id}` } as React.CSSProperties}>
      <button type="button" className="pf-popover__trigger" popoverTarget={id} aria-label={label}>
        {trigger}
      </button>
      <div id={id} popover="auto" className={["pf-popover", `pf-popover--${placement}`, className].filter(Boolean).join(" ")}>
        {children}
      </div>
    </pf-popover>
  );
}
