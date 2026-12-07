import React, { createContext, useContext, useState, useCallback, useRef, ReactNode } from 'react';
import Toast from '../base/toast/toast';
import { ToastType, ToastPosition, ToastOptions, Toast as ToastInterface, DEFAULT_TOAST_OPTIONS } from '../base/toast/toast-types';

/**
 * Toast Context Interface
 */
interface ToastContextType {
  show: (type: ToastType, content: string, options?: ToastOptions) => number;
  showSuccess: (content: string, options?: ToastOptions) => number;
  showError: (content: string, options?: ToastOptions) => number;
  showWarning: (content: string, options?: ToastOptions) => number;
  showInfo: (content: string, options?: ToastOptions) => number;
  closeToast: (id: number) => void;
  clearAll: () => void;
}

/**
 * Toast Provider Props
 */
interface ToastProviderProps {
  children: ReactNode;
}

/**
 * Grouped toasts by position
 */
interface ToastsByPosition {
  [key: string]: ToastInterface[];
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

/**
 * Hook to access toast functionality
 */
export const useToast = (): ToastContextType => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};

/**
 * ToastProvider
 * Manages toast notifications with multiple positions and types
 * Converted from Stencil.js ToasterService
 * @component
 * @category notifications
 * @example
 * // Wrap your app with ToastProvider
 * <ToastProvider>
 *   <App />
 * </ToastProvider>
 */
export const ToastProvider: React.FC<ToastProviderProps> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastInterface[]>([]);
  const nextId = useRef(0);

  /**
   * Show a toast message
   */
  const show = useCallback((type: ToastType, content: string, options: ToastOptions = {}): number => {
    const id = nextId.current++;

    const toastOptions: ToastOptions = {
      ...DEFAULT_TOAST_OPTIONS,
      ...options,
    };

    const toast: ToastInterface = {
      id,
      type,
      content,
      ...toastOptions,
    };

    setToasts(prev => [...prev, toast]);

    return id;
  }, []);

  /**
   * Convenience methods for different toast types
   */
  const showSuccess = useCallback((content: string, options: ToastOptions = {}): number => {
    return show(ToastType.SUCCESS, content, options);
  }, [show]);

  const showError = useCallback((content: string, options: ToastOptions = {}): number => {
    return show(ToastType.ERROR, content, options);
  }, [show]);

  const showWarning = useCallback((content: string, options: ToastOptions = {}): number => {
    return show(ToastType.WARNING, content, options);
  }, [show]);

  const showInfo = useCallback((content: string, options: ToastOptions = {}): number => {
    return show(ToastType.INFO, content, options);
  }, [show]);

  /**
   * Close a specific toast
   */
  const closeToast = useCallback((id: number): void => {
    setToasts(prev => prev.filter(toast => toast.id !== id));
  }, []);

  /**
   * Clear all toasts
   */
  const clearAll = useCallback((): void => {
    setToasts([]);
  }, []);

  /**
   * Group toasts by position
   */
  const toastsByPosition: ToastsByPosition = toasts.reduce((acc: ToastsByPosition, toast) => {
    const position = toast.position || ToastPosition.TOP_RIGHT;
    if (!acc[position]) {
      acc[position] = [];
    }
    acc[position].push(toast);
    return acc;
  }, {});

  const value: ToastContextType = {
    show,
    showSuccess,
    showError,
    showWarning,
    showInfo,
    closeToast,
    clearAll,
  };

  return (
    <ToastContext.Provider value={value}>
      {children}

      {/* One stack per corner in use; the default corner is always there, so its status region
          exists before the first toast arrives and screen readers announce it. */}
      {[...new Set<string>([ToastPosition.TOP_RIGHT, ...Object.keys(toastsByPosition)])].map((position) => (
        <div key={position} className={`pf-toasts pf-toasts--${position}`} role="status">
          {(toastsByPosition[position] ?? []).map((toast) => (
            <Toast key={toast.id} {...toast} onClose={closeToast} />
          ))}
        </div>
      ))}
    </ToastContext.Provider>
  );
};
