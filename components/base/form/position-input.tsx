"use client";

import React, { useId } from "react";
import GridPicker, { parseCell, type GridCell } from "./grid-picker";

type PositionOptions = string[] | Record<string, unknown>;

interface PositionInputProps {
  label?: string;
  /** Position as "row-col", or a key of `options` that maps to one. */
  value?: unknown;
  onChange: (value: string) => void;
  options?: PositionOptions;
  gridCols?: number;
  gridRows?: number;
}

/** Every "row-col" in a grid. */
export const gridValues = (cols: number, rows: number): string[] =>
  Array.from({ length: rows * cols }, (_, i) => `${Math.floor(i / cols)}-${i % cols}`);

/**
 * The cells to offer: an array's values, an object's "row-col" keys (inside the grid), or the
 * whole grid; and the selected cell, following an object's mapping when the value is one of its keys.
 */
export function positionCells(options: PositionOptions | undefined, value: unknown, cols: number, rows: number): { cells: GridCell[]; selected?: string } {
  let values: string[];
  if (Array.isArray(options)) values = options;
  else if (options && typeof options === "object") values = Object.keys(options);
  else values = gridValues(cols, rows);
  const cells = values.flatMap((v) => {
    const p = parseCell(v);
    return p && p.row < rows && p.col < cols ? [{ value: v, ...p }] : [];
  });
  const mapped = options && !Array.isArray(options) && typeof value === "string" ? options[value] : undefined;
  const selected = [mapped, value].find((v): v is string => parseCell(v) !== null);
  return { cells, selected };
}

/**
 * Grid position picker: a radio grid of "row-col" cells (see GridPicker).
 * @component
 * @category forms
 * @example
 * <PositionInput label="Text position" value="2-3" onChange={setPosition} />
 */
export default function PositionInput({ label, value, onChange, options, gridCols = 12, gridRows = 12 }: PositionInputProps) {
  const labelId = useId();
  const { cells, selected } = positionCells(options, value, gridCols, gridRows);
  const rows = Math.max(1, ...cells.map((c) => c.row + 1));

  return (
    <div className="flex flex-col gap-2 items-start">
      {label && (
        <div id={labelId} className="text-xs">
          {label}
        </div>
      )}
      <GridPicker
        label={label || "Position"}
        labelledBy={label ? labelId : undefined}
        cells={cells}
        selected={selected}
        onSelect={onChange}
        cols={gridCols}
        rows={rows}
      />
    </div>
  );
}
