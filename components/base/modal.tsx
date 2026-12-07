"use client";

import React, { useEffect, useRef } from "react";
import Close from "../base/close";

export const ModalDirection = {
  LEFT: "left",
  RIGHT: "right",
  TOP: "top",
  BOTTOM: "bottom",
  ORIGIN: "origin",
} as const;

export const ModalWidth = {
  FULL: "full",
  HALF: "1/2",
  THIRD: "1/3",
  QUARTER: "1/4",
  PANEL_SM: "panel-sm",
} as const;

export const ModalPosition = {
  TOP_LEFT: "top-left",
  TOP_RIGHT: "top-right",
  BOTTOM_LEFT: "bottom-left",
  BOTTOM_RIGHT: "bottom-right",
  CENTER: "center",
} as const;

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  children?: React.ReactNode;
  direction?: string;
  width?: string;
  position?: string;
  /**
   * True (default): the page behind is inert and focus stays inside. False: a side panel the page
   * stays usable beside, such as the theme editor.
   */
  modal?: boolean;
  bodyClass?: string;
  ariaLabel?: string;
}

const WIDTHS: Record<string, string> = {
  [ModalWidth.FULL]: "full",
  [ModalWidth.HALF]: "half",
  [ModalWidth.THIRD]: "third",
  [ModalWidth.QUARTER]: "quarter",
};

/**
 * A native `<dialog>`, opened and closed by `<pf-dialog>`: Esc, the backdrop (modal only) and the
 * close button all call `onClose`. Styles and animation: elements/components/pf-overlays.css.
 * @component
 * @category overlays
 * @example
 * <Modal isOpen={open} onClose={() => setOpen(false)} position={ModalPosition.CENTER} ariaLabel="Save theme">…</Modal>
 */
const Modal = ({
  isOpen,
  onClose,
  children,
  direction = ModalDirection.RIGHT,
  width = ModalWidth.PANEL_SM,
  position = ModalPosition.BOTTOM_RIGHT,
  modal = true,
  bodyClass = "modal-active",
  ariaLabel = "Modal dialog",
}: ModalProps) => {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    import("../../elements/components/pf-dialog");
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const handle = (e: Event) => {
      if (e.target === el) onClose();
    };
    el.addEventListener("pf-close", handle);
    return () => el.removeEventListener("pf-close", handle);
  }, [onClose]);

  useEffect(() => {
    if (!isOpen || !bodyClass) return;
    document.body.classList.add(bodyClass);
    return () => document.body.classList.remove(bodyClass);
  }, [isOpen, bodyClass]);

  const classes = [
    "pf-dialog",
    `pf-dialog--${position}`,
    WIDTHS[width] ? `pf-dialog--${WIDTHS[width]}` : "",
    direction !== ModalDirection.RIGHT ? `pf-dialog--from-${direction}` : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <pf-dialog ref={ref} open={isOpen} modeless={!modal}>
      <dialog className={classes} aria-label={ariaLabel}>
        <Close onClick={onClose} aria-label="Close dialog" />
        <div className="pf-dialog__body">{children}</div>
      </dialog>
    </pf-dialog>
  );
};

export default Modal;
