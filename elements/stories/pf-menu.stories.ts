import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import '../components/pf-menu';

interface MenuArgs {
  label: string;
  placement: 'bottom' | 'top' | 'right' | 'left';
  align: 'start' | 'end';
  trigger: 'click' | 'hover';
  menuRole: 'menu' | 'listbox' | 'presentation';
  keepOpen: boolean;
  persistent: boolean;
  disabled: boolean;
  width: string;
  maxHeight: string;
  offsetX: number;
  offsetY: number;
}

const meta: Meta<MenuArgs> = {
  title: 'Navigation/Menu',
  component: 'pf-menu',
  args: {
    label: 'Actions',
    placement: 'bottom',
    align: 'start',
    trigger: 'click',
    menuRole: 'menu',
    keepOpen: false,
    persistent: false,
    disabled: false,
    width: '',
    maxHeight: '',
    offsetX: 0,
    offsetY: 0,
  },
  argTypes: {
    placement: { control: 'inline-radio', options: ['bottom', 'top', 'right', 'left'] },
    align: { control: 'inline-radio', options: ['start', 'end'] },
    trigger: { control: 'inline-radio', options: ['click', 'hover'] },
    menuRole: { control: 'inline-radio', options: ['menu', 'listbox', 'presentation'] },
  },
  parameters: { actions: { handles: ['pf-select', 'pf-toggle'] } },
  render: (a) => html`<div style="padding: 6rem 8rem">
    <pf-menu label=${a.label} placement=${a.placement} align=${a.align} trigger=${a.trigger} menu-role=${a.menuRole}
      ?keep-open=${a.keepOpen} ?persistent=${a.persistent} ?disabled=${a.disabled}
      width=${a.width || nothing} max-height=${a.maxHeight || nothing} offset-x=${a.offsetX} offset-y=${a.offsetY}>
      <span slot="trigger">${a.label}</span>
      <pf-menu-item value="edit">Edit</pf-menu-item>
      <pf-menu-item value="duplicate">Duplicate</pf-menu-item>
      <pf-menu-item value="delete" disabled>Delete</pf-menu-item>
      <hr />
      <pf-menu-item value="download">Download</pf-menu-item>
      <pf-menu-item value="share">Share</pf-menu-item>
    </pf-menu>
  </div>`,
};
export default meta;
type Story = StoryObj<MenuArgs>;

export const Default: Story = {};

export const Hover: Story = { args: { trigger: 'hover', align: 'end' } };

export const Disabled: Story = { args: { disabled: true } };

export const Persistent: Story = { args: { persistent: true, keepOpen: true, maxHeight: '8rem' } };

/** Icons before the label and shortcuts at the far end. */
export const IconsAndShortcuts: Story = {
  render: () => html`<pf-menu label="Edit">
    <span slot="trigger">Edit</span>
    <pf-menu-item value="cut"><svg slot="icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor"><circle cx="4" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><path d="m5.5 10.5 7-8M10.5 10.5l-7-8"/></svg>Cut<kbd slot="actions">⌘X</kbd></pf-menu-item>
    <pf-menu-item value="copy">Copy<kbd slot="actions">⌘C</kbd></pf-menu-item>
    <pf-menu-item value="paste" label="Paste"><kbd slot="actions">⌘V</kbd></pf-menu-item>
  </pf-menu>`,
};

/** A choice: items are options, the active one selected; the menu opens on it. */
export const Listbox: Story = {
  render: () => html`<pf-menu label="Sort by" menu-role="listbox"
    @pf-select=${(e: CustomEvent<{ item: HTMLElement }>) => {
      for (const item of (e.currentTarget as HTMLElement).querySelectorAll('pf-menu-item')) item.toggleAttribute('active', item === e.detail.item);
    }}>
    <span slot="trigger">Sort by</span>
    <pf-menu-item value="name" active>Name</pf-menu-item>
    <pf-menu-item value="date">Date</pf-menu-item>
    <pf-menu-item value="size">Size</pf-menu-item>
  </pf-menu>`,
};

/** Opened by the page's own elements: any with a matching `data-menu`. */
export const PageTrigger: Story = {
  render: () => html`<button type="button" data-menu="row-1">Row actions</button>
    <pf-menu label="Row actions" trigger-id="row-1">
      <pf-menu-item>Open</pf-menu-item>
      <pf-menu-item>Move</pf-menu-item>
    </pf-menu>`,
};
