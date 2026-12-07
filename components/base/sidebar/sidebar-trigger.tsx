import React from "react";
import type { SidebarSide } from "../../../elements/components/pf-sidebar";

interface SidebarTriggerProps {
  /** The sidebar's `id`, for a toggle outside it. Inside a sidebar, leave it out. */
  target?: string;
  /** Names the button; `aria-expanded` (kept by the sidebar) says whether it is open. */
  label?: string;
  /** The sidebar's side, so the icon points the right way. */
  side?: SidebarSide;
  className?: string;
}

/**
 * The button that expands and collapses a sidebar (ATUI's at-sidebar-trigger). Inside the
 * sidebar it toggles that sidebar (`data-sidebar-toggle`); with `target` it toggles the sidebar
 * with that id from anywhere (`data-sidebar`). `<pf-sidebar>` keeps its `aria-expanded` and
 * `aria-controls` in step.
 */
export default function SidebarTrigger({ target, label = "Sidebar", side = "left", className }: SidebarTriggerProps) {
  return (
    <button
      type="button"
      className={["pf-sidebar__trigger", className].filter(Boolean).join(" ")}
      aria-label={label}
      data-side={side}
      {...(target ? { "data-sidebar": target } : { "data-sidebar-toggle": "" })}
    >
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        <rect x="2.75" y="3.75" width="14.5" height="12.5" rx="2" />
        <path d="M7.5 3.75v12.5M13 8l-2 2 2 2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
