import React from "react";

type CheckboxInputProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "checked"> & {
  label?: string;
  checked?: boolean;
  onChange: (checked: boolean) => void;
};

/** Labelled checkbox (`pf-field` markup, styled by elements/components/pf-field.css). */
export default function CheckboxInput({ label, checked, onChange, className, ...props }: CheckboxInputProps) {
  return (
    <label className={label ? "pf-field" : "pf-field pf-field--bare"}>
      {label && <span>{label}</span>}
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        {...props}
        className={["pf-field__control", className].filter(Boolean).join(" ")}
      />
    </label>
  );
}
