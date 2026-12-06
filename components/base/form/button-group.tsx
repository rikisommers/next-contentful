"use client";

import React, { useEffect, useId, useState } from "react";
import { ButtonSize, type ButtonSizeValue } from "../button/button.util";

/**
 * A row of tabs that reveals the selected option's content (progressive disclosure). Real
 * `role="tab"` buttons, server-rendered; `<pf-tabs>` adds arrow-key navigation and the theme's
 * secondary button sound. Styles: elements/components/pf-controls.css.
 * @component
 * @category forms
 * @example
 * <ButtonGroup
 *   label="Breakpoint"
 *   options={[
 *     { value: 'sm', label: 'Small', content: <SmallControls /> },
 *     { value: 'lg', label: 'Large', content: <LargeControls /> },
 *   ]}
 *   defaultValue="sm"
 * />
 */
export interface ButtonGroupOption {
  value: string;
  label: React.ReactNode;
  content?: React.ReactNode;
}

interface ButtonGroupProps {
  options?: ButtonGroupOption[];
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Accessible name for the tab list. */
  label?: string;
  className?: string;
  size?: ButtonSizeValue | string;
}

const ButtonGroup = ({ options = [], defaultValue, onChange, label, className = "", size = ButtonSize.SM }: ButtonGroupProps) => {
  const id = useId();
  const [selectedValue, setSelectedValue] = useState(defaultValue || options[0]?.value);

  useEffect(() => {
    import("../../../elements/components/pf-tabs");
  }, []);

  const select = (value: string) => {
    setSelectedValue(value);
    onChange?.(value);
  };

  const selected = options.find((o) => o.value === selectedValue);
  const tabId = (value: string) => `${id}-tab-${value}`;
  const panelId = `${id}-panel`;
  const sizeClass = size === ButtonSize.MD || size === ButtonSize.LG ? ` pf-tabs__tab--${size}` : "";

  return (
    <pf-tabs>
      <div className={["pf-tabs", className].filter(Boolean).join(" ")}>
        <div role="tablist" className="pf-tabs__list" aria-label={label}>
          {options.map((option) => {
            const isSelected = option.value === selectedValue;
            return (
              <button
                key={option.value}
                id={tabId(option.value)}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-controls={isSelected && option.content ? panelId : undefined}
                tabIndex={isSelected ? 0 : -1}
                className={`pf-tabs__tab${sizeClass}`}
                onClick={() => select(option.value)}
              >
                {option.label}
              </button>
            );
          })}
        </div>
        {selected?.content && (
          <div key={selected.value} id={panelId} role="tabpanel" aria-labelledby={tabId(selected.value)} className="pf-tabs__panel">
            {selected.content}
          </div>
        )}
      </div>
    </pf-tabs>
  );
};

export default ButtonGroup;
