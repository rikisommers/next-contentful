/**
 * Toast types (ATUI's `AtIToast`), apart from the element so a page can import them without Lit.
 * @module elements/components/toast-types
 */

export type ToastType = 'default' | 'success' | 'error' | 'warning' | 'info';
export type ToastPosition = 'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right';

/** One action offered on the toast (most often Undo). Taking it dismisses the toast. */
export interface ToastAction {
  label: string;
  onTrigger: () => void;
}

export interface ToastOptions {
  title?: string;
  position?: ToastPosition;
  /** Milliseconds before it goes; 0 keeps it until dismissed. */
  timeout?: number;
  /** A click anywhere on the toast dismisses it, and the timeout runs. */
  dismissible?: boolean;
  /** A close button. */
  closeButton?: boolean;
  /** A bar along the bottom counting the timeout down. For a toast with a deadline (an Undo). */
  showProgress?: boolean;
  /** The pointer over the toast stops its timeout. Focus inside it always does. */
  pauseOnHover?: boolean;
  action?: ToastAction;
}

export interface Toast extends ToastOptions {
  id: number;
  type: ToastType;
  message: string;
}

/** A shown toast, returned by `ToasterService.show`. */
export interface ToastHandle {
  /** Unique for the page's lifetime. */
  readonly id: number;
  /** Takes it down with the exit animation. Safe to call twice, or after it has gone. */
  dismiss(): Promise<void>;
}

export const DEFAULT_TOAST_OPTIONS: ToastOptions = {
  position: 'bottom-right',
  timeout: 5000,
  dismissible: true,
  closeButton: false,
  showProgress: false,
  pauseOnHover: false,
};
