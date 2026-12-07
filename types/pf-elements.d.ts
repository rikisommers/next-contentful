/** JSX types for the pf-* elements React renders on the server (React 19 sets their properties). */
import type { DetailedHTMLProps, HTMLAttributes } from 'react';

type ElementProps<P> = DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & P;

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'pf-button': ElementProps<{ sound?: string }>;
      'pf-slider': ElementProps<object>;
      'pf-tabs': ElementProps<object>;
      'pf-grid-picker': ElementProps<{ cols?: number }>;
      'pf-joystick': ElementProps<{ x?: number; y?: number }>;
      'pf-dialog': ElementProps<{ open?: boolean; modeless?: boolean; persistent?: boolean }>;
      'pf-toast': ElementProps<{ timeout?: number }>;
      'pf-ticker': ElementProps<{ paused?: boolean }>;
      'pf-tile': ElementProps<{ threshold?: number }>;
      'pf-sidebar': ElementProps<{
        open?: boolean;
        side?: 'left' | 'right';
        mode?: 'push' | 'over';
        collapsible?: 'icon' | 'offcanvas' | 'none';
        backdrop?: boolean;
        resizable?: boolean;
        'min-width'?: string;
        'max-width'?: string;
        'storage-key'?: string;
      }>;
      'pf-popover': ElementProps<{ hover?: boolean; placement?: 'top' | 'right' | 'bottom' | 'left' }>;
    }
  }
}
