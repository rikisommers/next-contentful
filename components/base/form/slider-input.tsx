"use client";

import React, { useEffect } from "react";
import { rangeProgress } from "../../../elements/components/pf-slider-progress";

type SliderInputProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value"> & {
  label?: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (value: number) => void;
};

/**
 * Labelled range slider with its value. The server renders the filled track (`--pf-progress`)
 * and the value; `<pf-slider>` keeps them in step while dragging, also outside React.
 */
export default function SliderInput({ label, value, min = 0, max = 100, step = 1, onChange, className, style, ...props }: SliderInputProps) {
  useEffect(() => {
    import("../../../elements/components/pf-slider");
  }, []);

  const progress = rangeProgress({ value: String(value), min: String(min), max: String(max) });

  return (
    <pf-slider>
      <label className="pf-field pf-field--range">
        {label && <span>{label}</span>}
        <span className="pf-field__value" aria-hidden="true">{value}</span>
        <input
          type="range"
          value={value}
          min={min}
          max={max}
          step={step}
          onChange={(e) => onChange(Number(e.target.value))}
          {...props}
          className={["pf-field__control", className].filter(Boolean).join(" ")}
          style={{ ...style, "--pf-progress": progress } as React.CSSProperties}
        />
      </label>
    </pf-slider>
  );
}
