"use client";

import React, { useEffect, useId, useRef } from "react";

export interface JoystickPosition {
  x: number;
  y: number;
}

interface JoystickInputProps {
  label?: string;
  value?: JoystickPosition;
  onChange?: (value: JoystickPosition) => void;
  className?: string;
}

/**
 * A 2D position pad (x and y from 0 to 100). The server renders the pad at the current position;
 * `<pf-joystick>` adds dragging (mouse, touch, pen) and the arrow keys, and reports each move.
 * Styles: elements/components/pf-controls.css.
 * @component
 * @category forms
 * @example
 * <JoystickInput label="Gradient position" value={{ x: 50, y: 50 }} onChange={setPosition} />
 */
const JoystickInput = ({ label, value = { x: 50, y: 50 }, onChange, className = "" }: JoystickInputProps) => {
  const ref = useRef<HTMLElement>(null);
  const labelId = useId();

  useEffect(() => {
    import("../../../elements/components/pf-joystick");
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el || !onChange) return;
    const handle = (e: Event) => onChange((e as CustomEvent<JoystickPosition>).detail);
    el.addEventListener("pf-change", handle);
    return () => el.removeEventListener("pf-change", handle);
  }, [onChange]);

  const { x, y } = value;

  return (
    <pf-joystick ref={ref} x={x} y={y}>
      <div className={["pf-joystick", className].filter(Boolean).join(" ")}>
        {label && <span id={labelId}>{label}</span>}
        <div
          className="pf-joystick__pad"
          role="slider"
          tabIndex={0}
          aria-labelledby={label ? labelId : undefined}
          aria-label={label ? undefined : "Position"}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={x}
          aria-valuetext={`X ${x}%, Y ${y}%`}
          aria-describedby={`${labelId}-help`}
          style={{ "--x": `${x}%`, "--y": `${y}%` } as React.CSSProperties}
        >
          <span className="pf-joystick__knob" />
        </div>
        <span id={`${labelId}-help`} className="sr-only">Arrow keys move the position; Shift moves faster; Home centres it.</span>
        <span className="pf-joystick__value" aria-hidden="true">
          X: {x}% Y: {y}%
        </span>
      </div>
    </pf-joystick>
  );
};

export default JoystickInput;
