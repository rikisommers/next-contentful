"use client";
import { useEffect, useState } from "react";
import { loadChat, toggleChat } from "../../lib/chat";

/**
 * The Ask button in the navigation: opens and closes the chat panel (`lib/chat.ts`), and mirrors
 * its open state. Step 1b of the live chat (#172): shown in development only.
 */
export default function AskButton() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    import("pf-elements/pf-tooltip");
    const onToggle = (e: Event) => setOpen((e as CustomEvent<{ open: boolean }>).detail.open);
    window.addEventListener("pf-chat-toggle", onToggle);
    return () => window.removeEventListener("pf-chat-toggle", onToggle);
  }, []);

  return (
    <pf-tooltip position="bottom" className="shrink-0 pointer-events-auto">
      <button
        slot="trigger"
        type="button"
        onClick={toggleChat}
        onPointerEnter={() => void loadChat()}
        onFocus={() => void loadChat()}
        aria-label="Ask about the work"
        aria-haspopup="dialog"
        aria-expanded={open}
        className="flex shrink-0 gap-1.5 justify-center items-center px-3 h-10 text-sm font-medium rounded-lg cursor-pointer pointer-events-auto text-[var(--text-color)] bg-[var(--surface1)] hover:text-[var(--accent-pri)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-pri)]"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.4A8 8 0 1 1 21 12Z" />
        </svg>
        Ask
      </button>
      <span>Ask about the work</span>
    </pf-tooltip>
  );
}
