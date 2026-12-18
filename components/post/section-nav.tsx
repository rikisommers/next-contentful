"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import type { BlockSection } from "../../lib/blocks/sections";

const noSubscribe = () => () => {};

/** Space between the content column and the rail, and between the rail and the screen's edge. */
const GAP = 16;

interface Placement {
  /** Distance from the rail's side of the screen, in px. */
  inset: number;
  /** Whether the article is at mid-screen (the rail hides above and below it). */
  visible: boolean;
}

/**
 * Where the rail goes: just outside the content column on `side`, or over the column's edge when
 * the screen has no room beside it. It never moves the content.
 */
export function placeRail(
  column: { left: number; right: number; top: number; bottom: number },
  viewport: { width: number; height: number },
  railWidth: number,
  side: "left" | "right",
): Placement {
  const room = side === "right" ? viewport.width - column.right : column.left;
  const inset = room >= railWidth + 2 * GAP ? room - GAP - railWidth : GAP;
  const middle = viewport.height / 2;
  return { inset, visible: column.top < middle && column.bottom > middle };
}

/**
 * The section nav of a case study, in the navigation's layer: fixed, above every component on the
 * page (rendered into `body`, outside the article's clipped layer), placed beside the content
 * column. The column is the parent of the article's sections; the rail follows it as the page
 * scrolls, resizes or the theme editor pushes the page.
 */
export default function SectionNav({ sections, side }: { sections: BlockSection[]; side: "left" | "right" }) {
  const nav = useRef<HTMLElement>(null);
  // False on the server and while hydrating, true after: `body` is there to render into.
  const mounted = useSyncExternalStore(noSubscribe, () => true, () => false);
  const [placement, setPlacement] = useState<Placement | null>(null);

  useEffect(() => {
    import("../../elements/components/pf-section-nav");
  }, []);

  const firstId = sections[0]?.id;
  useEffect(() => {
    if (!mounted || !firstId) return undefined;
    const column = document.getElementById(firstId)?.parentElement;
    if (!column) return undefined;

    let frame = 0;
    const update = () => {
      frame = 0;
      const width = nav.current?.offsetWidth || 44;
      setPlacement(placeRail(column.getBoundingClientRect(), { width: window.innerWidth, height: window.innerHeight }, width, side));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    // The column moves without the window resizing when the theme editor pushes the page.
    const observer = new ResizeObserver(schedule);
    observer.observe(column);
    if (column.parentElement) observer.observe(column.parentElement);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      observer.disconnect();
    };
  }, [mounted, firstId, side]);

  if (!mounted) return null;
  return createPortal(
    <pf-section-nav
      ref={nav}
      side={side}
      label="Sections"
      className="hidden xl:block fixed top-1/2 -translate-y-1/2 z-50 transition-opacity duration-200"
      style={{
        [side]: `${placement?.inset ?? GAP}px`,
        opacity: placement?.visible ? 1 : 0,
        pointerEvents: placement?.visible ? undefined : "none",
        visibility: placement?.visible ? undefined : "hidden",
      }}
    >
      {sections.map((s) => (
        <a key={s.id} href={`#${s.id}`}>
          {s.label}
        </a>
      ))}
    </pf-section-nav>,
    document.body,
  );
}
