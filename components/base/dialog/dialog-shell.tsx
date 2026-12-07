"use client";
import React, { useEffect, useId, useRef } from "react";
import type { DialogCloseReason } from "../../../elements/components/pf-dialog";

export type { DialogCloseReason };

/** Props Dialog and SidePanel share (ATUI's at-dialog and at-side-panel). */
export interface DialogBaseProps {
  open: boolean;
  /** The user asked to close (Esc, backdrop, the close button or a `data-close` button). */
  onClose: (reason: DialogCloseReason) => void;
  /** Heading in the header; names the dialog. */
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  /** Header controls before the close button (ATUI slot `actions`). */
  actions?: React.ReactNode;
  /** A row of actions under the content (ATUI slot `footer`). */
  footer?: React.ReactNode;
  children?: React.ReactNode;
  /** Accessible name when there is no `title` (ATUI `aria_label`). */
  ariaLabel?: string;
  /** Esc and the backdrop don't close it, e.g. an unsaved-changes guard (ATUI `close_esc` / `close_backdrop` false). */
  persistent?: boolean;
  /** Show the header's close button (ATUI `has_close_button`). Default true. */
  closeButton?: boolean;
  /** Pad the body (ATUI `padding`). Default true. */
  padding?: boolean;
  /** `id` for the pf-dialog, so `data-dialog="<id>"` buttons elsewhere toggle it (ATUI `trigger_id`). */
  id?: string;
  className?: string;
}

interface ShellProps extends DialogBaseProps {
  modeless: boolean;
  role?: "dialog" | "alertdialog";
  /** Layout classes for the <dialog>, e.g. `pf-dialog--center`. */
  layout: string;
}

const CloseIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <path d="M4 4l8 8M12 4l-8 8" />
  </svg>
);

/**
 * The markup both Dialog and SidePanel render inside `<pf-dialog>`; the element opens, closes and
 * reports close requests (elements/components/pf-dialog.ts). React owns `open`: it cancels the
 * element's `pf-close` and calls `onClose` instead. Styles: elements/components/pf-overlays.css.
 */
export default function DialogShell({
  open,
  onClose,
  title,
  subtitle,
  actions,
  footer,
  children,
  ariaLabel,
  persistent = false,
  closeButton = true,
  padding = true,
  id,
  className,
  modeless,
  role = "dialog",
  layout,
}: ShellProps) {
  const ref = useRef<HTMLElement>(null);
  const titleId = useId();
  const hasHeader = Boolean(title || subtitle || actions || closeButton);

  useEffect(() => {
    import("../../../elements/components/pf-dialog");
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const handle = (e: Event) => {
      if (e.target !== el) return;
      e.preventDefault(); // React owns `open`
      onClose((e as CustomEvent<{ reason: DialogCloseReason }>).detail.reason);
    };
    el.addEventListener("pf-close", handle);
    return () => el.removeEventListener("pf-close", handle);
  }, [onClose]);

  const classes = ["pf-dialog", layout, padding ? "" : "pf-dialog--flush", className].filter(Boolean).join(" ");

  return (
    <pf-dialog ref={ref} id={id} open={open || undefined} modeless={modeless || undefined} persistent={persistent || undefined}>
      <dialog className={classes} role={role === "alertdialog" ? "alertdialog" : undefined} aria-labelledby={title ? titleId : undefined} aria-label={title ? undefined : ariaLabel}>
        {hasHeader && (
          <header className="pf-dialog__header">
            <div className="pf-dialog__titles">
              {title && (
                <h2 id={titleId} className="pf-dialog__title">
                  {title}
                </h2>
              )}
              {subtitle && <p className="pf-dialog__subtitle">{subtitle}</p>}
            </div>
            {actions && <div className="pf-dialog__actions">{actions}</div>}
            {closeButton && (
              <button type="button" className="pf-dialog__close" data-close aria-label="Close">
                <CloseIcon />
              </button>
            )}
          </header>
        )}
        <div className="pf-dialog__body">{children}</div>
        {footer && <footer className="pf-dialog__footer">{footer}</footer>}
      </dialog>
    </pf-dialog>
  );
}
