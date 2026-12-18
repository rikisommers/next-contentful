import { css, html } from 'lit';
import { PfComponent } from './component';

export type PfLayoutTemplate = 'master-detail' | 'tabset' | 'content-container';

/**
 * @category Layout
 * @description Page templates: a master list beside its detail, a tab set over its content, or a
 * centred content column. The master-detail template fills its container's height; the master is a
 * fixed width and each side scrolls on its own, and in a container narrower than 40rem the master
 * stacks over the detail.
 * @prop template - `master-detail` (default), `tabset` or `content-container`.
 * @prop clip - With `master-detail`: the detail clips instead of scrolling, for a detail that scrolls inside itself.
 * @slot master - The master (with `master-detail`).
 * @slot detail - The detail (with `master-detail`).
 * @slot tabset-navigation - The tabs (with `tabset`).
 * @slot tabset-content - What the tabs show (with `tabset`).
 * @slot - The content (with `content-container`).
 * @csspart layout, master, detail, navigation, content
 * @cssprop --pf-layout-master-width - The master's width (16rem).
 * @cssprop --pf-layout-content-width - The content column's width (48rem).
 * @cssprop --pf-layout-content-padding - Space above and below the content column (4rem).
 */
export class PfLayout extends PfComponent {
  static override properties = {
    template: { type: String, reflect: true },
    clip: { type: Boolean, reflect: true },
  };
  declare template: PfLayoutTemplate;
  declare clip: boolean;

  static override styles = css`
    :host { container-type: inline-size; display: block; min-height: 0; }
    :host([hidden]) { display: none; }
    :host([template='master-detail']), :host(:not([template])) { height: 100%; }
    .layout { box-sizing: border-box; display: flex; min-height: 0; }
    .master-detail { height: 100%; overflow: hidden; }
    .master {
      box-sizing: border-box;
      border-inline-end: 1px solid var(--token-border-muted, color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 12%, transparent));
      display: flex;
      flex: 0 0 var(--pf-layout-master-width, 16rem);
      flex-direction: column;
      min-height: 0;
      overflow: auto;
    }
    .detail { display: flex; flex: 1 1 0; flex-direction: column; min-height: 0; min-width: 0; overflow: auto; }
    :host([clip]) .detail { overflow: hidden; }
    @container (max-width: 40rem) {
      .master-detail { flex-direction: column; height: auto; overflow: visible; }
      .master {
        border-block-end: 1px solid var(--token-border-muted, color-mix(in srgb, var(--token-text-foreground, var(--text-color, currentColor)) 12%, transparent));
        border-inline-end: 0;
        flex-basis: auto;
      }
    }
    .tabset { flex-direction: column; height: 100%; width: 100%; }
    .tabset .content { display: flex; flex: 1 1 auto; flex-direction: column; min-height: 0; overflow: auto; width: 100%; }
    .content-container { justify-content: center; padding-block: var(--pf-layout-content-padding, 4rem); }
    .column { display: flex; flex: 1 1 auto; flex-direction: column; max-width: var(--pf-layout-content-width, 48rem); padding-inline: 1rem; }
  `;

  constructor() {
    super();
    this.template = 'master-detail';
    this.clip = false;
  }

  protected override render() {
    switch (this.template) {
      case 'tabset':
        return html`<div class="layout tabset" part="layout" data-name="wrapper-tabset"
          ><div part="navigation"><slot name="tabset-navigation"></slot></div
          ><div class="content" part="content"><slot name="tabset-content"></slot></div></div>`;
      case 'content-container':
        return html`<div class="layout content-container" part="layout" data-name="wrapper-content-container"
          ><div class="column" part="content"><slot></slot></div></div>`;
      default:
        return html`<div class="layout master-detail" part="layout" data-name="wrapper-master-detail"
          ><div class="master" part="master"><slot name="master"></slot></div
          ><div class="detail" part="detail"><slot name="detail"></slot></div></div>`;
    }
  }
}

if (!customElements.get('pf-layout')) customElements.define('pf-layout', PfLayout);

declare global {
  interface HTMLElementTagNameMap {
    'pf-layout': PfLayout;
  }
}
