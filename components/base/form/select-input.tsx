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

/** Labelled select. Options can be plain strings or `{ value, label }` pairs. */
export default function SelectInput({ label, value, options, onChange, ...props }: SelectInputProps) {
  return (
    <label className="grid grid-cols-[1fr_100px] items-center justify-between gap-2">
      {label && <span className="flex-grow text-xs">{label}</span>}
      <select
        className="flex-grow text-xs p-1 bg-[var(--surface3)] rounded-md  text-[var(--text-color)] "
        value={value}
        onChange={(e) => onChange(e.target.value)}
        {...props}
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
