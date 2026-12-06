import React from "react";

type TextInputProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value"> & {
  label?: string;
  value?: string;
  onChange: (value: string) => void;
};

/** Labelled text input (`pf-field` markup, styled by elements/components/pf-field.css). */
export default function TextInput({ label, value, onChange, className, ...props }: TextInputProps) {
  return (
    <label className={label ? "pf-field" : "pf-field pf-field--bare"}>
      {label && <span>{label}</span>}
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        {...props}
        className={["pf-field__control", className].filter(Boolean).join(" ")}
      />
    </label>
  );
}
