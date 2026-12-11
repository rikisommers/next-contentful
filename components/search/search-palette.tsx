"use client";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
// The compat router is null under the App Router (the /lab spike), where a full navigation stands in.
import { useRouter } from "next/compat/router";
import { createPortal } from "react-dom";
import { searchEntries, type SearchEntry, type SearchIndex, type SearchKind } from "../../lib/search-match";

const GROUPS: { kind: SearchKind; label: string }[] = [
  { kind: "page", label: "Pages" },
  { kind: "article", label: "Work" },
  { kind: "topic", label: "Topics" },
];

// Fetched once per visit, on first open.
let indexPromise: Promise<SearchIndex> | null = null;
const loadIndex = () =>
  (indexPromise ??= fetch("/search.json").then((r) => {
    if (!r.ok) throw new Error(String(r.status));
    return r.json() as Promise<SearchIndex>;
  })).catch((e) => {
    indexPromise = null; // allow a retry on the next open
    throw e;
  });

/** A short excerpt of the body text around the first query word, for article results. */
function excerpt(entry: SearchEntry, query: string): string | undefined {
  const word = query.trim().toLowerCase().split(/\s+/)[0];
  if (!entry.text || !word) return entry.subtitle;
  const at = entry.text.toLowerCase().indexOf(word);
  if (at < 0) return entry.subtitle;
  const start = Math.max(0, at - 40);
  return `${start ? "…" : ""}${entry.text.slice(start, at + 80).trim()}…`;
}

/**
 * The search dialog: a combobox over pages, work and topics. Arrow keys move, Enter opens,
 * Escape or a click outside closes. Focus returns to the search button (handled by the launcher).
 */
export default function SearchPalette({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [entries, setEntries] = useState<SearchEntry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [shortcut, setShortcut] = useState("Ctrl K");

  useEffect(() => {
    inputRef.current?.focus();
    // Platform is only known in the browser; this component never renders on the server.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- client-only label
    if (/Mac|iPhone|iPad/.test(navigator.platform)) setShortcut("⌘K");
    let live = true;
    loadIndex().then(
      (index) => live && setEntries(index.entries),
      () => live && setFailed(true)
    );
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      live = false;
      document.body.style.overflow = overflow;
    };
  }, []);

  const results = useMemo(() => (entries ? searchEntries(entries, query, query ? 20 : 12) : []), [entries, query]);
  // Grouped for display; `flat` is the keyboard order.
  const grouped = GROUPS.map((g) => ({ ...g, items: results.filter((r) => r.kind === g.kind) }))
    .filter((g) => g.items.length)
    .map((g, i, all) => ({ ...g, start: all.slice(0, i).reduce((n, prev) => n + prev.items.length, 0) }));
  const flat = grouped.flatMap((g) => g.items);
  const current = Math.min(active, Math.max(flat.length - 1, 0));
  const optionId = (i: number) => `${id}-opt-${i}`;

  const go = (entry: SearchEntry | undefined) => {
    if (!entry) return;
    onClose();
    if (router) void router.push(entry.url);
    else window.location.assign(entry.url);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!flat.length) return;
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((current + step + flat.length) % flat.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      go(flat[current]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    } else if (e.key === "Tab") {
      e.preventDefault(); // keep focus in the dialog; results are reached with the arrow keys
    }
  };

  useEffect(() => {
    document.getElementById(optionId(current))?.scrollIntoView({ block: "nearest" });
  });

  // A portal keeps the dialog out of the navigation's stacking context and pointer-events: none.
  return createPortal(
    <div
      className="fixed inset-0 z-[1000] flex justify-center items-start px-4 pt-[12vh] bg-black/50 backdrop-blur-sm"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search the site"
        className="flex overflow-hidden flex-col w-full max-w-[640px] max-h-[70vh] rounded-xl shadow-2xl bg-[var(--body-background-color)] text-[var(--text-color)] border border-[var(--subtext-color)]/20"
      >
        <div className="flex gap-3 items-center px-4 border-b border-[var(--subtext-color)]/20">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="shrink-0 text-[var(--subtext-color)]">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            ref={inputRef}
            type="search"
            role="combobox"
            aria-expanded={flat.length > 0}
            aria-controls={flat.length ? `${id}-list` : undefined}
            aria-activedescendant={flat.length ? optionId(current) : undefined}
            aria-autocomplete="list"
            aria-label="Search pages, work and topics"
            placeholder="Search pages, work and topics"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            className="py-4 w-full text-base bg-transparent outline-none placeholder:text-[var(--subtext-color)]"
          />
          <kbd className="hidden sm:block shrink-0 px-2 py-1 text-xs rounded border border-[var(--subtext-color)]/30 text-[var(--subtext-color)]">Esc</kbd>
        </div>

        {/* Status messages sit outside the listbox, which may hold only options. */}
        <div role="status" className="empty:hidden p-2">
          {failed && <p className="p-4 text-sm text-[var(--subtext-color)]">Search could not load. Close it and try again.</p>}
          {!failed && !entries && <p className="p-4 text-sm text-[var(--subtext-color)]">Loading…</p>}
          {entries && !flat.length && (
            <p className="p-4 text-sm text-[var(--subtext-color)]">
              No results for “{query}”. Try a skill, tool or project name.
            </p>
          )}
        </div>

        {flat.length > 0 && (
        <div id={`${id}-list`} role="listbox" aria-label="Results" className="overflow-y-auto p-2">
          {grouped.map((group) => (
            <div key={group.kind} role="group" aria-label={group.label} className="mb-2">
              <p className="px-3 pt-2 pb-1 text-xs text-[var(--subtext-color)]" aria-hidden="true">
                {group.label}
              </p>
              {group.items.map((entry, n) => {
                const i = group.start + n;
                const selected = i === current;
                const detail = entry.kind === "article" ? excerpt(entry, query) : entry.subtitle;
                return (
                  <div
                    key={entry.url}
                    id={optionId(i)}
                    role="option"
                    aria-selected={selected}
                    onMouseMove={() => setActive(i)}
                    onClick={() => go(entry)}
                    className={`flex flex-col gap-0.5 px-3 py-2 rounded-lg cursor-pointer ${selected ? "bg-[var(--surface1)]" : ""}`}
                  >
                    <span className={selected ? "text-[var(--accent-pri)]" : ""}>{entry.title}</span>
                    {detail && <span className="text-sm line-clamp-1 text-[var(--subtext-color)]">{detail}</span>}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        )}

        <p className="hidden sm:flex gap-4 px-4 py-2 text-xs border-t border-[var(--subtext-color)]/20 text-[var(--subtext-color)]">
          <span>↑ ↓ to move</span>
          <span>Enter to open</span>
          <span>{shortcut} to toggle</span>
        </p>
      </div>
    </div>,
    document.body
  );
}
