"use client";

import React, { useEffect, useRef } from "react";
import { ToastType } from "./toast-types";

export interface ToastProps {
  id: number;
  type?: ToastType;
  content: string;
  title?: string;
  dismissible?: boolean;
  onClose?: (id: number) => void;
  /** Milliseconds before it dismisses itself (paused while hovered or focused); 0 keeps it. */
  timeout?: number;
}

const ICONS: Record<string, string> = {
  [ToastType.SUCCESS]:
    "M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z",
  [ToastType.ERROR]:
    "M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z",
  [ToastType.WARNING]:
    "M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z",
  info: "M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z",
};
const CLOSE =
  "M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z";

/** Errors and warnings interrupt (alert); the rest are read out politely by the stack's status region. */
const isUrgent = (type: ToastType) => type === ToastType.ERROR || type === ToastType.WARNING;

/**
 * A notification. `<pf-toast>` runs the auto-dismiss timer (paused while hovered or focused) and
 * the exit animation, then calls `onClose`. Styles: elements/components/pf-overlays.css.
 * @component
 * @category notifications
 * @example
 * <Toast id={1} type={ToastType.SUCCESS} content="Saved" timeout={3000} onClose={remove} />
 */
const Toast = ({ id, type = ToastType.DEFAULT, content, title = "", dismissible = true, onClose, timeout = 3000 }: ToastProps) => {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    import("../../../elements/components/pf-toast");
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el || !onClose) return;
    const handle = () => onClose(id);
    el.addEventListener("pf-dismiss", handle);
    return () => el.removeEventListener("pf-dismiss", handle);
  }, [id, onClose]);

  const kind = type === ToastType.DEFAULT ? ToastType.INFO : type;

  return (
    <pf-toast ref={ref} timeout={timeout}>
      <div className={`pf-toast pf-toast--${kind}`} role={isUrgent(type) ? "alert" : undefined}>
        <svg className="pf-toast__icon" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
          <path fillRule="evenodd" clipRule="evenodd" d={ICONS[kind] ?? ICONS.info} />
        </svg>
        <div className="pf-toast__body">
          {title && <p className="pf-toast__title">{title}</p>}
          <p className="pf-toast__message">{content}</p>
        </div>
        {dismissible && (
          <button type="button" className="pf-toast__close" data-dismiss aria-label="Dismiss notification">
            <svg fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
              <path fillRule="evenodd" clipRule="evenodd" d={CLOSE} />
            </svg>
          </button>
        )}
      </div>
    </pf-toast>
  );
};

export default Toast;
