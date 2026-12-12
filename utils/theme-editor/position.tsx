/**
 * The theme editor's position controls: `<pf-grid-picker>` tags (the element renders the label,
 * grid, dot and legend), fed from the theme's position options. Loaded in `utils/themeEditor.tsx`.
 */
import React from "react";
import SelectInput from "../../components/base/form/select-input";
import type { GridHighlight } from "../../elements/components/pf-grid-picker";
import type { SelectOption } from "./types";
import { heroSubtextRow, spanCount } from "../themes/config/hero-layouts";

type PositionOptions = string[] | Record<string, unknown>;

const CELL = /^(\d+)-(\d+)$/;

/** "row-col" as numbers, or null. */
export function parseCell(value: unknown): { row: number; col: number } | null {
  if (typeof value !== "string") return null;
  const m = CELL.exec(value);
  return m ? { row: Number(m[1]), col: Number(m[2]) } : null;
}

/**
 * The cells to offer (an array's "row-col" values, an object's "row-col" keys, or undefined for the
 * whole grid), the selected cell (following an object's mapping when the value is one of its keys),
 * and how many rows they use.
 */
export function positionChoice(options: PositionOptions | undefined, value: unknown, cols: number, rows: number) {
  const values = Array.isArray(options) ? options : options && typeof options === "object" ? Object.keys(options) : undefined;
  const cells = values?.filter((v) => {
    const p = parseCell(v);
    return p !== null && p.row < rows && p.col < cols;
  });
  const mapped = options && !Array.isArray(options) && typeof value === "string" ? options[value] : undefined;
  const selected = [mapped, value].find((v): v is string => parseCell(v) !== null);
  const usedRows = cells?.length ? Math.max(...cells.map((c) => parseCell(c)!.row + 1)) : rows;
  return { cells, selected, rows: usedRows };
}

/** A position picker for one theme key. */
export function PositionPicker({ label, value, options, onChange, cols = 12, rows = 12 }: {
  label?: string;
  value: unknown;
  options?: PositionOptions;
  onChange: (value: string) => void;
  cols?: number;
  rows?: number;
}) {
  const choice = positionChoice(options, value, cols, rows);
  return (
    <pf-grid-picker
      label={label || "Position"}
      hide-label={!label}
      value={choice.selected}
      options={choice.cells?.join(" ")}
      cols={cols}
      rows={choice.rows}
      onpf-change={(e) => onChange(e.detail.value)}
    />
  );
}

export interface PositionSpan {
  key: string;
  label: string;
  color: string;
  positionKey: string;
  colSpanKey: string;
  colSpan?: number;
  rowSpanKey?: string | null;
  rowSpan?: number;
}

interface PositionWithSpansProps {
  label?: string;
  value: unknown;
  onChange: (value: string) => void;
  options?: PositionOptions;
  cols?: number;
  rows?: number;
  spans?: PositionSpan[];
  currentTheme?: { data: Record<string, unknown> } | null;
  currentBreakpoint?: string;
  componentType?: "hero" | "header";
  onColSpanChange?: ((spanKey: string, value: number) => void) | null;
  colSpanOptions?: SelectOption[] | null;
  colSpanValue?: unknown;
  onRowSpanChange?: ((spanKey: string, value: number | "auto") => void) | null;
  rowSpanOptions?: SelectOption[] | null;
  rowSpanValue?: unknown;
  editableSpanKey?: string | null;
}

/** The cells a span covers from its start, inside the grid. */
const spanCells = (start: { row: number; col: number }, colSpan: number, rowSpan: number, cols: number, rows: number) => {
  const cells: string[] = [];
  for (let r = start.row; r < start.row + rowSpan && r < rows; r++) {
    for (let c = start.col; c < start.col + colSpan && c < cols; c++) cells.push(`${r}-${c}`);
  }
  return cells;
};

/**
 * A hero or header position picker that also shows where the text spans sit (tinted cells and a
 * legend), with the editable span's column and row span below.
 */
export function PositionWithSpans({
  label,
  value,
  onChange,
  options,
  cols = 12,
  rows = 12,
  spans = [],
  currentTheme = null,
  currentBreakpoint = "",
  componentType = "hero",
  onColSpanChange = null,
  colSpanOptions = null,
  colSpanValue = null,
  onRowSpanChange = null,
  rowSpanOptions = null,
  rowSpanValue = null,
  editableSpanKey = null,
}: PositionWithSpansProps) {
  const gridRows = componentType === "header" ? 1 : rows;
  const choice = positionChoice(options, value, cols, gridRows);
  const data = currentTheme?.data ?? {};
  const at = (key: string | null | undefined) => (key ? data[`${key}${currentBreakpoint}`] || data[key] : undefined);

  const placed = spans.map((span) => {
    const start = parseCell(at(span.positionKey) || "0-0") ?? { row: 0, col: 0 };
    const colSpan = Number(at(span.colSpanKey) || span.colSpan || 1) || 1;
    const rowSpan = at(span.rowSpanKey) || span.rowSpan || 1;
    return { ...span, start, colSpan, rowSpan };
  });
  // The site draws a subtitle placed on the title's cells on the row after the title; show it there.
  const title = placed.find((s) => s.key === "text");
  const subtitle = placed.find((s) => s.key === "subtext");
  let moved = false;
  if (title && subtitle) {
    const area = (s: typeof title) => ({ ...s.start, colSpan: s.colSpan, rowSpan: spanCount(s.rowSpan) });
    const row = heroSubtextRow(area(title), area(subtitle));
    moved = row !== subtitle.start.row;
    subtitle.start = { ...subtitle.start, row };
  }
  const resolved = placed.map((span) => {
    const rowSpanShown = typeof span.rowSpan === "number" ? span.rowSpan : 1; // "auto" is drawn as one row
    return { ...span, cells: spanCells(span.start, span.colSpan, rowSpanShown, cols, gridRows) };
  });
  const highlights: GridHighlight[] = resolved.map((span) => ({
    name: span.label,
    color: span.color,
    cells: span.cells,
    detail: `${span.colSpan}×${span.rowSpan === "auto" ? "auto" : typeof span.rowSpan === "number" ? span.rowSpan : 1}`,
  }));
  const editable = resolved.find((s) => s.key === editableSpanKey);

  return (
    <div className="flex flex-col gap-2 items-start w-full">
      <pf-grid-picker
        label={label || "Position"}
        hide-label={!label}
        value={choice.selected}
        options={choice.cells?.join(" ")}
        cols={cols}
        rows={gridRows}
        // JSON, so React can set it as an attribute before the element has loaded
        highlights={JSON.stringify(highlights)}
        onpf-change={(e) => onChange(e.detail.value)}
      />
      {moved && (
        <p className="text-xs opacity-70" role="status">
          The subtitle overlaps the title here, so it is placed on the row below the title.
        </p>
      )}
      {editableSpanKey && (
        <div className="w-full mt-2 flex flex-col gap-2">
          {onColSpanChange && colSpanOptions && (
            <SelectInput
              label="Col Span"
              value={String(colSpanValue ?? editable?.colSpan ?? 12)}
              options={colSpanOptions}
              onChange={(val) => onColSpanChange(editableSpanKey, Number(val))}
            />
          )}
          {onRowSpanChange && rowSpanOptions && (
            <SelectInput
              label="Row Span"
              value={String(rowSpanValue ?? editable?.rowSpan ?? 1)}
              options={rowSpanOptions}
              onChange={(val) => onRowSpanChange(editableSpanKey, val === "auto" ? "auto" : Number(val))}
            />
          )}
        </div>
      )}
    </div>
  );
}
