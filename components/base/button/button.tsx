"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { ButtonType, ButtonSound, ButtonSize, type ButtonTypeValue, type ButtonSizeValue } from "./button.util";

/**
 * A button or link styled as a button. The server renders a real `<button>` or `<a>` inside
 * `<pf-button>`: it works and is styled by CSS (elements/components/pf-button.css) before any
 * JavaScript. The Lit element loads after hydration and adds the theme's click sound.
 * @component
 * @category buttons
 * @example
 * <Button label="Submit" type={ButtonType.PRIMARY} onClick={submit} />
 * @example
 * // A link with the hover wipe
 * <Button href="/contact" label="Get in touch" type={ButtonType.PRIMARY} effect="wipe" />
 * @example
 * // Icon-only: give it a name
 * <Button aria-label="Close" onClick={close}><CloseIcon /></Button>
 * @example
 * // Slots, as ATUI's at-button: icon before the label, children after it, iconAfter last
 * <Button label="Download" icon={<DownloadIcon />} iconAfter={<ArrowIcon />} />
 */
export interface ButtonProps {
  label?: string;
  onClick?: () => void;
  /** Renders a link styled as a button instead of a `<button>`. */
  href?: string;
  /** For links, e.g. from `linkProps()`. */
  target?: string;
  rel?: string;
  /** Visual style, not the HTML type: the element is always `type="button"`. */
  type?: ButtonTypeValue | string;
  size?: ButtonSizeValue | string;
  /** Hover effect. `wipe`: a highlight rises behind the label. */
  effect?: "wipe";
  /** A sound name instead of the theme's primary button sound. */
  sound?: string;
  /** Slot before the label (`.pf-button__icon`), e.g. an icon. Decorative: hidden from assistive technology. */
  icon?: React.ReactNode;
  /** Slot after the label and children (`.pf-button__icon-after`). Decorative. */
  iconAfter?: React.ReactNode;
  /** Default slot: after the label, or instead of it. */
  children?: React.ReactNode;
  /** Accessible name; required when the button has only an icon. */
  "aria-label"?: string;
  className?: string;
  disabled?: boolean;
}

const TYPES = new Set<string>(Object.values(ButtonType));
const SIZES = new Set<string>(Object.values(ButtonSize));

/** The CSS classes for a button: the same markup works without React (see pf-button.css). */
export function buttonClasses({ type, size, effect, className }: Pick<ButtonProps, "type" | "size" | "effect" | "className">): string {
  return [
    "pf-button",
    `pf-button--${TYPES.has(String(type)) ? type : ButtonType.DEFAULT}`,
    size && size !== ButtonSize.MD && SIZES.has(String(size)) ? `pf-button--${size}` : "",
    effect ? `pf-button--${effect}` : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");
}

/** Loads the Lit element after hydration (once; the module registers itself). */
const loadElement = () => import("../../../elements/components/pf-button");

const Button = ({
  label,
  onClick,
  href,
  target,
  rel,
  type = ButtonType.DEFAULT,
  size = ButtonSize.MD,
  effect,
  sound,
  icon,
  iconAfter,
  children,
  "aria-label": ariaLabel,
  className,
  disabled,
}: ButtonProps) => {
  useEffect(() => {
    loadElement();
  }, []);

  const classes = buttonClasses({ type, size, effect, className });
  const content = (
    <>
      {icon && (
        <span className="pf-button__icon" aria-hidden="true">
          {icon}
        </span>
      )}
      {label && <span className="pf-button__label">{label}</span>}
      {children}
      {iconAfter && (
        <span className="pf-button__icon-after" aria-hidden="true">
          {iconAfter}
        </span>
      )}
    </>
  );

  return (
    <pf-button sound={sound}>
      {href ? (
        <Link href={href} target={target} rel={rel} onClick={onClick} className={classes} aria-label={ariaLabel}>
          {content}
        </Link>
      ) : (
        <button type="button" onClick={onClick} className={classes} aria-label={ariaLabel} disabled={disabled}>
          {content}
        </button>
      )}
    </pf-button>
  );
};

export default Button;
export { ButtonType, ButtonSound, ButtonSize };
