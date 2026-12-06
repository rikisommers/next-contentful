import React from "react";

type ColorInputProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value"> & {
  label?: string;
  value?: string;
  onChange: (value: string) => void;
};

/** Labelled colour swatch (`pf-field` markup, styled by elements/components/pf-field.css). */
export default function ColorInput({ label, value, onChange, className, ...props }: ColorInputProps) {
  return (
    <label className={label ? "pf-field" : "pf-field pf-field--bare"}>
      {label && <span>{label}</span>}
      <input
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        {...props}
        className={["pf-field__control", className].filter(Boolean).join(" ")}
      />
    </label>
  );
}
