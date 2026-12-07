"use client";
import React from "react";
import DialogShell, { type DialogBaseProps } from "./dialog-shell";

export type DialogSize = "xs" | "sm" | "md" | "lg" | "xl";

export interface DialogProps extends DialogBaseProps {
  /** `alertdialog` for a confirmation that interrupts (ATUI `role`). */
  role?: "dialog" | "alertdialog";
  /** Width, as the side panel sizes. Default `sm` (400px). */
  size?: DialogSize;
}

/**
 * A centred modal dialog (ATUI `at-dialog`): the page behind is inert and focus stays inside. A
 * header with title, subtitle, actions and a close button; the content; a footer for actions.
 * @component
 * @category overlays
 * @example
 * <Dialog open={open} onClose={() => setOpen(false)} title="Save theme"
 *   footer={<><Button label="Cancel" onClick={() => setOpen(false)} /><Button label="Save" type="primary" onClick={save} /></>}>
 *   …
 * </Dialog>
 */
export default function Dialog({ size = "sm", role = "dialog", ...props }: DialogProps) {
  return <DialogShell {...props} role={role} modeless={false} layout={`pf-dialog--center pf-dialog--from-bottom pf-dialog--${size}`} />;
}
