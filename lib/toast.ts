/**
 * Toasts for the site: `useToast()` (or `toast`) shows them through the library's toaster service
 * (`elements/components/toaster.ts`), loaded on first use so Lit stays out of the first-load bundle.
 * The `<pf-toaster>` element renders and runs them; nothing here holds markup or state.
 */
import type { ToastHandle, ToastOptions, ToastType } from "../elements/components/toast-types";

export type { ToastHandle, ToastOptions, ToastType };

/** The site's toasts: top right, three seconds, a close button, held while hovered. */
const SITE_DEFAULTS: ToastOptions = { position: "top-right", timeout: 3000, closeButton: true, pauseOnHover: true };

let service: Promise<typeof import("../elements/components/toaster").ToasterService> | null = null;

/** Loads the service once and sets the site's defaults (which also puts the live region in the page). */
export function loadToaster() {
  service ??= import("../elements/components/toaster").then(({ ToasterService }) => {
    ToasterService.configure(SITE_DEFAULTS);
    return ToasterService;
  });
  return service;
}

const show = async (type: ToastType, message: string, options?: ToastOptions): Promise<ToastHandle> =>
  (await loadToaster()).show(type, message, options);

export const toast = {
  show,
  showSuccess: (message: string, options?: ToastOptions) => show("success", message, options),
  showError: (message: string, options?: ToastOptions) => show("error", message, options),
  showWarning: (message: string, options?: ToastOptions) => show("warning", message, options),
  showInfo: (message: string, options?: ToastOptions) => show("info", message, options),
  clearAll: async () => (await loadToaster()).clear(),
};

/** The toast functions (the same object on every render). */
export const useToast = () => toast;
