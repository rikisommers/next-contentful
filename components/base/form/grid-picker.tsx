"use client";

import React, { useEffect } from "react";

export interface GridCell {
  /** The value, "row-col". */
  value: string;
  row: number;
  col: number;
  /** Extra words for the cell's name, e.g. "text span". */
  note?: string;
  style?: React.CSSProperties;
}

interface GridPickerProps {
  /** Accessible name for the group (the visible label, if any, is rendered by the caller). */
  label: string;
  labelledBy?: string;
  cells: GridCell[];
  selected?: string;
  onSelect: (value: string) => void;
  cols: number;
  rows: number;
  className?: string;
}

/** "row-col" as numbers, or null. */
export function parseCell(value: unknown): { row: number; col: number } | null {
  if (typeof value !== "string") return null;
  const m = /^(\d+)-(\d+)$/.exec(value);
  return m ? { row: Number(m[1]), col: Number(m[2]) } : null;
}

/**
 * A grid of radio cells placed by row and column, with a dot that slides to the selection (CSS).
 * Only the selected cell is in the Tab order; `<pf-grid-picker>` adds the arrow keys.
 * Styles: elements/components/pf-controls.css.
 */
export default function GridPicker({ label, labelledBy, cells, selected, onSelect, cols, rows, className }: GridPickerProps) {
  useEffect(() => {
    import("../../../elements/components/pf-grid-picker");
  }, []);

  const current = cells.find((c) => c.value === selected);
  const focusable = current?.value ?? cells[0]?.value;

  return (
    <pf-grid-picker cols={cols}>
      <div
        role="radiogroup"
        aria-label={labelledBy ? undefined : label}
        aria-labelledby={labelledBy}
        className={["pf-grid-picker", rows === 1 ? "pf-grid-picker--row" : "", className].filter(Boolean).join(" ")}
        style={{ "--cols": cols, "--rows": rows, "--row": current?.row ?? 0, "--col": current?.col ?? 0 } as React.CSSProperties}
      >
        {cells.map((cell) => (
          <button
            key={cell.value}
            type="button"
            role="radio"
            aria-checked={cell.value === selected}
            aria-label={`Row ${cell.row + 1}, column ${cell.col + 1}${cell.note ? ` (${cell.note})` : ""}`}
            tabIndex={cell.value === focusable ? 0 : -1}
            className="pf-grid-picker__cell"
            style={{ gridRow: cell.row + 1, gridColumn: cell.col + 1, ...cell.style }}
            onClick={() => onSelect(cell.value)}
          />
        ))}
        {current && <span className="pf-grid-picker__indicator" aria-hidden="true" />}
      </div>
    </pf-grid-picker>
  );
}
