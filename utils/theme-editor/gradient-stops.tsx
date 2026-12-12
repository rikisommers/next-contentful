/**
 * Theme editor control for the CSS gradient's extra colour stops: each stop is a colour and a
 * position (a percentage of the gradient, kept inside the spread when drawn). Stops can be added
 * and removed; the list is saved in order of position.
 */
import React from "react";
import { gradientStops, type GradientStop } from "../css-gradient";

const MAX_STOPS = 6;

/** Where a new stop goes: halfway between the last stop (or the start) and the spread. */
export function nextStop(stops: GradientStop[], spread: number): GradientStop {
  const from = stops.length ? stops[stops.length - 1].at : 0;
  const to = Math.max(from, Math.min(100, spread));
  return { color: "#888888", at: Math.round((from + to) / 2) };
}

export default function GradientStopsInput({
  label,
  value,
  spread,
  onChange,
}: {
  label: string;
  value: unknown;
  spread: number;
  onChange: (stops: GradientStop[]) => void;
}) {
  const stops = gradientStops(value);
  const update = (index: number, patch: Partial<GradientStop>) =>
    onChange(gradientStops(stops.map((stop, i) => (i === index ? { ...stop, ...patch } : stop))));

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-xs mb-1">{label}</legend>
      {stops.length === 0 && <p className="text-xs opacity-70">Start and end colours only.</p>}
      {stops.map((stop, index) => (
        // Stops reorder by position, so the key is the index: the row shows whatever stop sits there.
        <div key={index} className="grid grid-cols-[auto_1fr_auto] items-center gap-2">
          <input
            type="color"
            aria-label={`Stop ${index + 1} colour`}
            value={stop.color}
            onChange={(e) => update(index, { color: e.target.value })}
            className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent p-0"
          />
          <pf-slider
            label={`Stop ${index + 1} position (%)`}
            hide-label
            value={stop.at}
            min={0}
            max={100}
            step={1}
            onpf-change={(e: CustomEvent<{ value: number }>) => update(index, { at: e.detail.value })}
          />
          <pf-button
            size="sm"
            variant="transparent"
            label={`Remove stop ${index + 1}`}
            onClick={() => onChange(stops.filter((_, i) => i !== index))}
          >
            ✕
          </pf-button>
        </div>
      ))}
      {stops.some((stop) => stop.at > spread) && (
        <p className="text-xs opacity-70">Stops past the spread ({spread}%) are drawn at it.</p>
      )}
      <pf-button
        size="sm"
        disabled={stops.length >= MAX_STOPS}
        onClick={() => onChange([...stops, nextStop(stops, spread)])}
      >
        Add colour stop
      </pf-button>
    </fieldset>
  );
}
