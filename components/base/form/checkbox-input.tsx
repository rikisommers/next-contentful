import React from "react";

type CheckboxInputProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "checked"> & {
  label?: string;
  checked?: boolean;
  onChange: (checked: boolean) => void;
};

export default function CheckboxInput({ label, checked, onChange, ...props }: CheckboxInputProps) {
  return (
    <label  className="flex items-center gap-2">
      {label && <span className="text-xs">{label}</span>}
      <input
        type="checkbox"
        checked={checked}
        onChange={e => onChange(e.target.checked)}
        {...props}
        style={{ marginRight: 8 }}
      />
    </label>
  );
} 