/** JSX types for the pf-* elements React renders on the server (React 19 sets their properties). */
import type { DetailedHTMLProps, HTMLAttributes } from 'react';

type ElementProps<P> = DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & P;

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'pf-button': ElementProps<{ sound?: string }>;
      'pf-slider': ElementProps<object>;
    }
  }
}
