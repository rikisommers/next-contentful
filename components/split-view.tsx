"use client";

import { useCallback, useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import PostBody from "./post/post-body";
import { isEnabled } from "../lib/flags";
import { SPLIT_MEDIA, SPLIT_QUERY, caseStudySlugOf, openSlug, resolvePath, type SplitCaseStudy } from "../lib/split-view";

type PaneState =
  | { status: "loading" }
  | { status: "ready"; study: SplitCaseStudy }
  | { status: "error" };

/** Answers already fetched, by slug, so reopening a case study is instant. */
const cache = new Map<string, SplitCaseStudy>();

/** Whether the screen is wide enough for the split view; `null` until measured (server, first render). */
function useWide(): boolean | null {
  const [wide, setWide] = useState<boolean | null>(null);
  useEffect(() => {
    const media = window.matchMedia(SPLIT_MEDIA);
    const update = () => setWide(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return wide;
}

/** Fetches a case study for the pane; protected ones go to the full page (it has the password gate). */
function useCaseStudy(slug: string | null, onProtected: (slug: string) => void): PaneState | null {
  const [state, setState] = useState<{ slug: string; pane: PaneState } | null>(null);
  useEffect(() => {
    if (!slug || cache.has(slug)) return undefined;
    let live = true;
    fetch(`/api/case-study/${encodeURIComponent(slug)}`)
      .then(async (res) => {
        if (res.status === 403) {
          onProtected(slug);
          return;
        }
        if (!res.ok) throw new Error(String(res.status));
        const study = (await res.json()) as SplitCaseStudy;
        cache.set(slug, study);
        if (live) setState({ slug, pane: { status: "ready", study } });
      })
      .catch(() => {
        if (live) setState({ slug, pane: { status: "error" } });
      });
    return () => {
      live = false;
    };
  }, [slug, onProtected]);

  if (!slug) return null;
  const cached = cache.get(slug);
  if (cached) return { status: "ready", study: cached };
  return state?.slug === slug ? state.pane : { status: "loading" };
}

/**
 * A landing page that, on extra-large screens, opens case studies from its grids in a pane beside
 * them (`lib/split-view.ts`). Narrower screens, modified clicks and the flag off keep ordinary links.
 */
export default function SplitView({ children }: { children: ReactNode }) {
  const router = useRouter();
  const wide = useWide();
  const enabled = isEnabled("splitView") && wide === true;
  const slug = enabled ? openSlug(router.query) : null;
  const pane = useRef<HTMLElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  // Whether this page pushed the entry the pane is on, so closing can go Back instead of adding one.
  const pushed = useRef(false);

  const basePath = resolvePath(router.pathname, router.query);

  const open = useCallback(
    (next: string) => {
      const query = { ...router.query, [SPLIT_QUERY]: next };
      const url = { pathname: router.pathname, query };
      const as = `/articles/${encodeURIComponent(next)}`;
      // Switching case studies replaces the entry, so Back always closes the pane.
      const method = openSlug(router.query) ? router.replace : router.push;
      method(url, as, { shallow: true, scroll: false });
      pushed.current = true;
    },
    [router],
  );

  const close = useCallback(() => {
    if (pushed.current && window.history.length > 1) {
      pushed.current = false;
      router.back();
    } else {
      router.replace(basePath, undefined, { shallow: true, scroll: false });
    }
  }, [router, basePath]);

  // The article page itself, in place of the masked entry.
  const toFullPage = useCallback(
    (target: string) => {
      router.replace(`/articles/${encodeURIComponent(target)}`);
    },
    [router],
  );
  const state = useCaseStudy(slug, toFullPage);

  // Open from any case study link in the page (every tile variant), unless the click asks for a tab.
  const onClickCapture = (event: MouseEvent<HTMLDivElement>) => {
    if (!enabled || event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = (event.target as Element).closest?.("a[href]") as HTMLAnchorElement | null;
    if (!link || (link.target && link.target !== "_self") || link.hasAttribute("download")) return;
    const next = caseStudySlugOf(link.href, window.location.origin);
    if (!next) return;
    event.preventDefault();
    event.stopPropagation();
    opener.current = link;
    open(next);
  };

  // The URL says /articles/<slug>: if the screen gets too narrow for the pane, show that page.
  const narrowedOpen = isEnabled("splitView") && wide === false && openSlug(router.query);
  useEffect(() => {
    if (narrowedOpen) toFullPage(narrowedOpen);
  }, [narrowedOpen, toFullPage]);

  // Focus moves into the pane when it opens or changes, and back to the tile when it closes.
  useEffect(() => {
    if (slug) {
      pane.current?.focus({ preventScroll: true });
      pane.current?.scrollTo({ top: 0 });
      return undefined;
    }
    opener.current?.focus({ preventScroll: true });
    return undefined;
  }, [slug]);

  // Esc closes the pane, unless something else (a dialog, the search palette) handled it.
  useEffect(() => {
    if (!slug) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) close();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [slug, close]);

  const title = state?.status === "ready" ? state.study.title : "";

  return (
    <div className={slug ? "split-view grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-start" : undefined} onClickCapture={onClickCapture}>
      <div className="min-w-0">{children}</div>
      {slug && (
        <section
          ref={pane}
          tabIndex={-1}
          aria-label={title || "Case study"}
          aria-busy={state?.status === "loading"}
          data-lenis-prevent
          className="split-view__pane sticky top-0 h-screen overflow-y-auto overscroll-contain outline-none border-l border-[var(--surface2)] bg-[var(--body-background-color)]"
        >
          {title && (
            <Head>
              <title>{title}</title>
            </Head>
          )}
          <div className="sticky top-0 z-10 flex gap-2 justify-end items-center px-6 pt-24 pb-3 bg-[var(--body-background-color)]">
            <Link href={`/articles/${encodeURIComponent(slug)}`} className="px-3 py-1 text-sm rounded-md bg-[var(--surface1)] text-[var(--text-color)]">
              Open full page
            </Link>
            <button
              type="button"
              onClick={close}
              aria-label="Close case study"
              className="px-3 py-1 text-sm rounded-md bg-[var(--surface1)] text-[var(--text-color)]"
            >
              Close
            </button>
          </div>
          {state?.status === "loading" && <div className="m-8 h-64 rounded-lg animate-pulse bg-[var(--surface1)]" />}
          {state?.status === "error" && (
            <p className="m-8 text-[var(--subtext-color)]">
              This case study couldn&apos;t load here. <Link href={`/articles/${encodeURIComponent(slug)}`} className="underline">Open the full page</Link>.
            </p>
          )}
          {state?.status === "ready" && <PostBody blocks={state.study.blocks} firstHeading="h2" anchors={false} />}
        </section>
      )}
    </div>
  );
}
