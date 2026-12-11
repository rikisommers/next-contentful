"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";

// The palette (and the index it fetches) loads only when search is first opened.
const loadPalette = () => import("./search-palette");
const SearchPalette = dynamic(loadPalette, { ssr: false });

const isTyping = (target: EventTarget | null) => {
  const el = target as HTMLElement | null;
  return !!el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName));
};

/**
 * Search button for the navigation, plus the keyboard shortcuts: ⌘K / Ctrl+K anywhere, and "/"
 * when not typing in a field. Opens the search palette.
 */
export default function SearchLauncher() {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    import("../../elements/components/pf-tooltip");
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey && !isTyping(e.target)) {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    buttonRef.current?.focus();
  }, []);

  return (
    <>
      <pf-tooltip position="bottom" className="shrink-0 pointer-events-auto">
      <button
        slot="trigger"
        ref={buttonRef}
        type="button"
        onClick={() => setOpen(true)}
        onPointerEnter={() => void loadPalette()}
        onFocus={() => void loadPalette()}
        aria-label="Search the site"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-keyshortcuts="Meta+K Control+K /"
        className="flex shrink-0 justify-center items-center w-10 h-10 rounded-lg cursor-pointer pointer-events-auto text-[var(--text-color)] bg-[var(--surface1)] hover:text-[var(--accent-pri)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-pri)]"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
      </button>
      <span>Search <kbd>/</kbd></span>
      </pf-tooltip>
      {open && <SearchPalette onClose={close} />}
    </>
  );
}
