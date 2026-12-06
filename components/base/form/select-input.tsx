import React from "react";

export type SelectOption = string | { value: string; label?: string };

type SelectInputProps = Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "onChange" | "value"> & {
  label?: string;
  value?: string;
  options: SelectOption[];
  onChange: (value: string) => void;
};

const optionValue = (opt: SelectOption) => (typeof opt === "string" ? opt : opt.value);
const optionLabel = (opt: SelectOption) => (typeof opt === "string" ? opt : (opt.label ?? opt.value));

/**
 * Labelled select (`pf-field` markup, styled by elements/components/pf-field.css). Options can be
 * plain strings or `{ value, label }` pairs. Without a label, pass `aria-label`.
 */
export default function SelectInput({ label, value, options, onChange, className, ...props }: SelectInputProps) {
  return (
    <label className={label ? "pf-field" : "pf-field pf-field--bare"}>
      {label && <span>{label}</span>}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        {...props}
        className={["pf-field__control", className].filter(Boolean).join(" ")}
      >
        {options.map((opt) => (
          <option key={optionValue(opt)} value={optionValue(opt)}>
            {optionLabel(opt)}
          </option>
        ))}
      </select>
    </label>
  );
}
