"use client";
import React, { useEffect } from "react";

interface TickerProps {
  /** The text to scroll. Read once by assistive technology. */
  text: string;
  /** Classes for the band (`.pf-ticker`). */
  className?: string;
  /** Seconds for one loop. */
  speed?: number;
  /** Copies of the text in each half of the loop: enough to fill the widest band. */
  repetitions?: number;
}

/**
 * Text scrolling sideways in a loop. The scrolling is CSS (elements/components/pf-ticker.css): it
 * runs before any JavaScript, pauses on hover and focus, and stays still for reduced motion.
 * `<pf-ticker>` adds the pause button that moving text needs, and pauses while off screen.
 * @example
 * <Ticker text="Let's make something great" speed={30} />
 */
export default function Ticker({ text, className = "", speed = 20, repetitions = 4 }: TickerProps) {
  useEffect(() => {
    import("../../elements/components/pf-ticker");
  }, []);

  if (!text) return null;

  const group = (key: number) => (
    <span className="pf-ticker__group" key={key}>
      {Array.from({ length: Math.max(1, repetitions) }, (_, i) => (
        <span className="pf-ticker__item" key={i}>
          {text}
        </span>
      ))}
    </span>
  );

  return (
    <pf-ticker>
      <div
        className={["pf-ticker", className].filter(Boolean).join(" ")}
        style={{ "--pf-ticker-duration": `${speed}s` } as React.CSSProperties}
      >
        <span className="pf-ticker__label">{text}</span>
        <span className="pf-ticker__track" aria-hidden="true">
          {group(0)}
          {group(1)}
        </span>
        <button type="button" className="pf-ticker__toggle" aria-pressed="false" aria-label="Pause scrolling text">
          <svg className="pf-ticker__pause" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <rect x="3" y="2" width="3.5" height="12" rx="1" />
            <rect x="9.5" y="2" width="3.5" height="12" rx="1" />
          </svg>
          <svg className="pf-ticker__play" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <path d="M4 2.5v11a1 1 0 0 0 1.5.86l9-5.5a1 1 0 0 0 0-1.72l-9-5.5A1 1 0 0 0 4 2.5Z" />
          </svg>
        </button>
      </div>
    </pf-ticker>
  );
}
