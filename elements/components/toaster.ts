/**
 * The toaster service (ATUI's `ToasterService`): shows a toast from anywhere, framework-free. It
 * creates one `<pf-toaster>` per corner on first use and hands the toast to it.
 * @module elements/components/toaster
 */
import { PfToaster } from './pf-toaster';
import { DEFAULT_TOAST_OPTIONS, type Toast, type ToastHandle, type ToastOptions, type ToastPosition, type ToastType } from './toast-types';

export * from './toast-types';

let nextId = 0;
const containers = new Map<ToastPosition, PfToaster>();

/** Defaults for every toast this page shows (the site's corner, timeout and buttons). */
let pageDefaults: ToastOptions = {};

/** The toaster for a corner: the one already in the page, or a new one at the end of `body`. */
export function toasterAt(position: ToastPosition = DEFAULT_TOAST_OPTIONS.position!): PfToaster {
  const existing = containers.get(position);
  if (existing?.isConnected) return existing;
  const el = document.createElement('pf-toaster');
  el.position = position;
  document.body.append(el);
  containers.set(position, el);
  return el;
}

export const ToasterService = {
  /**
   * Sets defaults for every later toast (merged over the library's). Also puts the default
   * corner's toaster in the page now, so its live region exists before the first toast and
   * screen readers announce it.
   */
  configure(defaults: ToastOptions): void {
    pageDefaults = { ...pageDefaults, ...defaults };
    toasterAt(this.options().position);
  },

  options(options: ToastOptions = {}): ToastOptions {
    return { ...DEFAULT_TOAST_OPTIONS, ...pageDefaults, ...options };
  },

  /**
   * Shows a toast. Returns a handle, for a caller that needs to take it down itself (a toast for a
   * condition rather than an event: a poll that can't reach its service, an upload still running).
   */
  show(type: ToastType, message: string, options: ToastOptions = {}): ToastHandle {
    const id = nextId++;
    const toast: Toast = { id, type, message, ...this.options(options) };
    const toaster = toasterAt(toast.position);
    toaster.addToast(toast);
    // The toaster it went into, not a later lookup: that one may have been replaced since.
    return { id, dismiss: () => toaster.removeToast(id) };
  },

  success(message: string, options?: ToastOptions): ToastHandle {
    return this.show('success', message, options);
  },
  error(message: string, options?: ToastOptions): ToastHandle {
    return this.show('error', message, options);
  },
  warning(message: string, options?: ToastOptions): ToastHandle {
    return this.show('warning', message, options);
  },
  info(message: string, options?: ToastOptions): ToastHandle {
    return this.show('info', message, options);
  },

  /** Takes every toast down, with the exit animation. */
  async clear(): Promise<void> {
    await Promise.all([...containers.values()].map((t) => t.clear()));
  },
};
