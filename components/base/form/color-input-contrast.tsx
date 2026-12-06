import React, { useMemo } from "react";
import { checkColorContrast } from "../../utils/accessibility-helper";

/**
 * Color input with WCAG contrast ratio warning indicator
 * Extends the basic color picker with live contrast feedback
 * The user retains full control -- warnings are advisory, not blocking
 * @component
 * @category base
 *
 * @param {Object} props
 * @param {string} props.label - Input label text
 * @param {string} props.value - Current hex color value
 * @param {Function} props.onChange - Callback when color changes
 * @param {string | null} [props.contrastAgainst] - Hex color to check contrast against
 * @param {string | null} [props.contrastLabel] - Label for the contrast pairing (e.g. "text on background")
 *
 * @example
 * // Basic usage with contrast checking
 * <ColorInputContrast
 *   label="Text Color"
 *   value="#ffffff"
 *   onChange={(hex) => setTextColor(hex)}
 *   contrastAgainst="#000000"
 *   contrastLabel="text on background"
 * />
 *
 * @example
 * // Without contrast checking (behaves like regular ColorInput)
 * <ColorInputContrast
 *   label="Accent Color"
 *   value="#ff5500"
 *   onChange={(hex) => setAccent(hex)}
 * />
 */
export default function ColorInputContrast({
  label,
  value,
  onChange,
  contrastAgainst,
  contrastLabel,
  ...props
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value"> & {
  label?: string;
  value?: string;
  onChange: (value: string) => void;
  contrastAgainst?: string;
  contrastLabel?: string;
}) {
  const contrastResult = useMemo(() => {
    if (!contrastAgainst || !value) return null;
    return checkColorContrast(value, contrastAgainst);
  }, [value, contrastAgainst]);

  const getContrastIndicator = () => {
    if (!contrastResult) return null;

    const { ratio, wcagAA, wcagAALarge } = contrastResult;
    const ratioDisplay = ratio.toFixed(1);

    if (wcagAA) {
      return (
        <span
          className="text-[10px] px-1 py-0.5 rounded bg-green-800/30 text-green-400"
          title={`Contrast ratio ${ratioDisplay}:1 – Passes WCAG AA`}
          role="status"
        >
          AA {ratioDisplay}:1
        </span>
      );
    }

    if (wcagAALarge) {
      return (
        <span
          className="text-[10px] px-1 py-0.5 rounded bg-yellow-800/30 text-yellow-400"
          title={`Contrast ratio ${ratioDisplay}:1 – Passes for large text only (18pt+)`}
          role="status"
        >
          AA-lg {ratioDisplay}:1
        </span>
      );
    }

    return (
      <span
        className="text-[10px] px-1 py-0.5 rounded bg-red-800/30 text-red-400"
        title={`Contrast ratio ${ratioDisplay}:1 – Does not meet WCAG AA (needs 4.5:1${contrastLabel ? ` for ${contrastLabel}` : ''})`}
        role="status"
      >
        ⚠ {ratioDisplay}:1
      </span>
    );
  };

  return (
    <label className="pf-field pf-field--color">
      {label && <span>{label}</span>}
      {getContrastIndicator()}
      <input
        className="pf-field__control"
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label || "Color picker"}
        {...props}
      />
    </label>
  );
}
