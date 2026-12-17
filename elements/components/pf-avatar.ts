import { css, html, nothing } from 'lit';
import { PfComponent } from './component';

/**
 * @category Decoration
 * @description A person's picture, or their initials when there's none. Decorative unless `alt`
 * names it: then the element is an image with that name (the picture's alt, or the initials read
 * as the name instead of letters). Three sizes, three colours for the initials, round or square.
 * Overlapping avatars go in an element with the `pf-avatar-group` class.
 * @prop src - The picture's URL (about twice the displayed size for sharp screens: 48, 64 or 80px).
 * @prop alt - Names the person; leave it out when a name is already next to the avatar.
 * @prop initials - Shown when there's no picture, or it fails to load.
 * @prop size - `sm` (24px), `md` (32px, default) or `lg` (40px).
 * @prop variant - The initials' colours: `primary` (the accent), `secondary` (default) or `muted`.
 * @prop shape - `round` (default) or `square`.
 * @slot - Content after the picture or initials (a status dot).
 * @csspart avatar, image, initials
 * @cssprop --pf-avatar-bg, --pf-avatar-fg - Override the variant's colours.
 * @cssprop --pf-avatar-size - The size, set by `size`.
 */
export class PfAvatar extends PfComponent {
  static override properties = {
    src: { type: String },
    alt: { type: String },
    initials: { type: String },
    size: { type: String, reflect: true },
    variant: { type: String, reflect: true },
    shape: { type: String, reflect: true },
    _failed: { state: true },
  };
  declare src: string | undefined;
  declare alt: string | undefined;
  declare initials: string | undefined;
  declare size: 'sm' | 'md' | 'lg';
  declare variant: 'primary' | 'secondary' | 'muted';
  declare shape: 'round' | 'square';
  declare _failed: boolean;

  static override styles = css`
    :host {
      --pf-avatar-size: 2rem;
      --_bg: var(--token-surface-1, var(--surface2, #e4e4e7));
      --_fg: var(--token-text-foreground, var(--text-color, #111));
      display: inline-flex;
      flex: none;
      position: relative;
      vertical-align: middle;
    }
    :host([hidden]) { display: none; }
    :host([size='sm']) { --pf-avatar-size: 1.5rem; }
    :host([size='lg']) { --pf-avatar-size: 2.5rem; }
    :host([variant='primary']) { --_bg: var(--token-state-active-accent, var(--accent-pri, #111)); --_fg: var(--token-color-brand-primary-foreground, var(--text-on-accent, var(--token-text-inv, var(--text-color-inv, #fff)))); }
    :host([variant='muted']) { --_bg: var(--token-surface-0, var(--surface1, #f4f4f5)); --_fg: var(--token-text-muted, var(--subtext-color, #555)); }
    .avatar {
      align-items: center;
      background: var(--pf-avatar-bg, var(--_bg));
      border-radius: 50%;
      color: var(--pf-avatar-fg, var(--_fg));
      display: inline-flex;
      font-size: calc(var(--pf-avatar-size) * 0.4);
      font-weight: 500;
      height: var(--pf-avatar-size);
      justify-content: center;
      overflow: hidden;
      text-transform: uppercase;
      user-select: none;
      width: var(--pf-avatar-size);
    }
    :host([shape='square']) .avatar { border-radius: 0.375rem; }
    img { height: 100%; object-fit: cover; width: 100%; }
  `;

  constructor() {
    super();
    this.size = 'md';
    this.variant = 'secondary';
    this.shape = 'round';
    this._failed = false;
  }

  protected override willUpdate(changed: Map<string, unknown>): void {
    if (changed.has('src')) this._failed = false;
  }

  protected override updated(): void {
    // Named: the host is the image (initials read as the name, not letter by letter).
    if (this.alt) {
      this.setAttribute('role', 'img');
      this.setAttribute('aria-label', this.alt);
    } else if (this.getAttribute('role') === 'img') {
      this.removeAttribute('role');
      this.removeAttribute('aria-label');
    }
  }

  protected override render() {
    const picture = this.src && !this._failed;
    return html`<span class="avatar" part="avatar" data-name="avatar-container" aria-hidden="true">${picture
      ? html`<img part="image" data-name="avatar-image" src=${this.src!} alt="" @error=${() => { this._failed = true; }} />`
      : this.initials
        ? html`<span part="initials" data-name="avatar-initials">${this.initials}</span>`
        : nothing}</span><slot></slot>`;
  }
}

if (!customElements.get('pf-avatar')) customElements.define('pf-avatar', PfAvatar);

declare global {
  interface HTMLElementTagNameMap {
    'pf-avatar': PfAvatar;
  }
}
