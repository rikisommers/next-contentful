import { css, html } from 'lit';
import { PfComponent } from './component';

export type SkeletonShape = 'text' | 'heading' | 'circle' | 'block';

/**
 * @category Feedback
 * @description A placeholder in the shape of content while it loads: lines of text, a heading,
 * a circle (an avatar) or a block (a picture). Decoration: hidden from screen readers, so mark the
 * region around it `aria-busy="true"`, or use `pf-loading` for a status that is announced. The
 * shimmer stops under reduced motion.
 * @prop shape - `text` (default), `heading`, `circle` or `block`. Reflected.
 * @prop lines - For `text`: how many lines (default 1; the last of several is shorter).
 * @prop width, height - CSS lengths, instead of the shape's.
 * @prop ratio - For `block`: its aspect ratio (default `16 / 9`).
 * @cssprop --pf-skeleton-color - The placeholder colour.
 * @csspart bone
 */
export class PfSkeleton extends PfComponent {
  static override properties = {
    shape: { reflect: true },
    lines: { type: Number },
    width: {},
    height: {},
    ratio: {},
  };
  declare shape: SkeletonShape;
  declare lines: number;
  declare width: string | undefined;
  declare height: string | undefined;
  declare ratio: string | undefined;

  static override styles = css`
    :host { --_h: 0.875rem; --_r: 0.25rem; display: flex; flex-direction: column; gap: 0.5rem; width: 100%; }
    :host([hidden]) { display: none; }
    :host([shape='heading']) { --_h: 1.75rem; --_r: 0.375rem; width: 50%; }
    :host([shape='circle']) { --_h: 2.5rem; --_r: 50%; width: auto; }
    :host([shape='block']) { --_r: 0.75rem; }
    .bone {
      background: var(--pf-skeleton-color, color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 10%, transparent));
      border-radius: var(--_r);
      height: var(--_h);
      overflow: hidden;
      position: relative;
      width: 100%;
    }
    :host([shape='circle']) .bone { width: var(--_h); }
    :host([shape='block']) .bone { aspect-ratio: var(--_ratio, 16 / 9); height: auto; }
    .bone.short { width: 60%; }
    .bone::after {
      animation: shimmer 1.4s ease-in-out infinite;
      background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 8%, transparent), transparent);
      content: '';
      inset: 0;
      position: absolute;
      translate: -100% 0;
    }
    @keyframes shimmer { to { translate: 100% 0; } }
    @media (prefers-reduced-motion: reduce) { .bone::after { display: none; } }
  `;

  constructor() {
    super();
    this.shape = 'text';
    this.lines = 1;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.setAttribute('aria-hidden', 'true');
  }

  protected override render() {
    const count = this.shape === 'text' ? Math.max(1, Math.floor(this.lines || 1)) : 1;
    const style = [
      this.width ? `width:${this.width}` : '',
      this.height ? `height:${this.height}` : '',
      this.ratio ? `--_ratio:${this.ratio}` : '',
    ].filter(Boolean).join(';');
    return html`${Array.from({ length: count }, (_, i) => html`<div class="bone ${count > 1 && i === count - 1 ? 'short' : ''}" part="bone" style=${style}></div>`)}`;
  }
}

if (!customElements.get('pf-skeleton')) customElements.define('pf-skeleton', PfSkeleton);

declare global {
  interface HTMLElementTagNameMap {
    'pf-skeleton': PfSkeleton;
  }
}
