"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { CANVAS_PATH, toggleSidebar, type SidebarTab } from "../../lib/chat";
import { useChatConfig } from "../navigation/app-sidebar";

/** A phone, as the sidebar reckons it: no room beside the page. */
const NARROW = "(max-width: 40rem)";

/** Whether the app sidebar is open on `tab`, from its `pf-sidebar-tab` reports. */
export function useSidebarTab(tab: SidebarTab): boolean {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onTab = (e: Event) => {
      const detail = (e as CustomEvent<{ tab: SidebarTab; open: boolean }>).detail;
      setOpen(detail.open && detail.tab === tab);
    };
    window.addEventListener("pf-sidebar-tab", onTab);
    return () => window.removeEventListener("pf-sidebar-tab", onTab);
  }, [tab]);
  return open;
}

const BUTTON =
  "flex shrink-0 gap-1.5 justify-center items-center h-10 text-sm font-medium rounded-lg cursor-pointer pointer-events-auto text-[var(--text-color)] bg-[var(--surface1)] hover:text-[var(--accent-pri)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-pri)] aria-pressed:text-[var(--accent-pri)]";

/**
 * The Ask button in the navigation (the live chat, #172): shown when the page has a chat (the
 * `chat` flag, or the mock-up in development). On a wide
 * window it opens and closes the app sidebar on its Chat tab; on a phone it opens the chat as a
 * screen of its own, the canvas page (`/ask`), which draws the chat there.
 */
export default function AskButton() {
  const router = useRouter();
  const open = useSidebarTab("chat");
  const config = useChatConfig();

  useEffect(() => {
    if (config) import("pf-elements/pf-tooltip");
  }, [config]);

  if (!config) return null;

  const onClick = () => {
    if (matchMedia(NARROW).matches) {
      if (router.pathname !== CANVAS_PATH) router.push(CANVAS_PATH);
    } else toggleSidebar("chat");
  };

  return (
    <pf-tooltip position="bottom" className="shrink-0 pointer-events-auto">
      <button slot="trigger" type="button" onClick={onClick} aria-label="Ask about the work" aria-pressed={open} className={`${BUTTON} px-3`}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.4A8 8 0 1 1 21 12Z" />
        </svg>
        Ask
      </button>
      <span>Ask about the work</span>
    </pf-tooltip>
  );
}

/** The theme editor's button (development only): opens and closes the app sidebar on its Theme editor tab. */
export function ThemeEditorButton() {
  const open = useSidebarTab("theme");
  return (
    <button type="button" onClick={() => toggleSidebar("theme")} aria-label="Theme editor" aria-pressed={open} className={`${BUTTON} w-10`}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <path d="M15 4v16" />
      </svg>
    </button>
  );
}
