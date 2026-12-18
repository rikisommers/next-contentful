import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '../components/pf-sidebar';
import '../components/pf-sidebar-menu';

interface SidebarArgs { open: boolean; side: 'left' | 'right'; mode: 'push' | 'over'; collapsible: 'icon' | 'offcanvas' | 'none'; backdrop: boolean; resizable: boolean; size: 'menu' | 'xs' | 'sm' | 'md' | 'auto' }

const icon = html`<svg slot="icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="2.5" y="2.5" width="11" height="11" rx="2"/></svg>`;

const meta: Meta<SidebarArgs> = {
  title: 'Layout/Sidebar',
  component: 'pf-sidebar',
  args: { open: true, side: 'left', mode: 'push', collapsible: 'icon', backdrop: false, resizable: false, size: 'menu' },
  argTypes: {
    side: { control: 'inline-radio', options: ['left', 'right'] },
    mode: { control: 'inline-radio', options: ['push', 'over'] },
    collapsible: { control: 'inline-radio', options: ['icon', 'offcanvas', 'none'] },
    size: { control: 'inline-radio', options: ['menu', 'xs', 'sm', 'md', 'auto'] },
  },
  parameters: { layout: 'fullscreen', actions: { handles: ['pf-toggle', 'pf-resize'] } },
  render: (a) => html`<div style="height:32rem;position:relative;overflow:hidden">
    <pf-sidebar id="story-sidebar" ?open=${a.open} label="Docs" heading="Docs" side=${a.side} mode=${a.mode} collapsible=${a.collapsible}
      ?backdrop=${a.backdrop} ?resizable=${a.resizable} size=${a.size}>
      <pf-sidebar-menu label="Guides">
        <pf-sidebar-item href="#start" label="Start" badge="3" active>${icon}</pf-sidebar-item>
        <pf-sidebar-submenu label="Tokens" open>${icon}
          <pf-sidebar-item href="#colour" label="Colour"></pf-sidebar-item>
          <pf-sidebar-item href="#type" label="Type"><button slot="actions" type="button" aria-label="Type options" style="border:0;background:none;color:inherit;cursor:pointer">⋯</button></pf-sidebar-item>
        </pf-sidebar-submenu>
        <pf-sidebar-item label="Settings">${icon}</pf-sidebar-item>
      </pf-sidebar-menu>
      <main slot="page-content" style="padding:1rem"><pf-sidebar-trigger target="story-sidebar" label="Docs"></pf-sidebar-trigger><p>The page.</p></main>
    </pf-sidebar>
  </div>`,
};
export default meta;
type Story = StoryObj<SidebarArgs>;

export const Default: Story = {};
export const Over: Story = { args: { mode: 'over', backdrop: true } };
export const Offcanvas: Story = { args: { collapsible: 'offcanvas' } };
export const Resizable: Story = { args: { resizable: true } };
export const Right: Story = { args: { side: 'right' } };
export const Rail: Story = { args: { open: false, collapsible: 'icon' } };
export const AutoWidth: Story = { args: { size: 'auto' } };
export const TwoSidebars: Story = {
  render: () => html`<div style="height:32rem;position:relative;overflow:hidden">
    <pf-sidebar id="story-nav" open label="Navigation" heading="Navigation">
      <pf-sidebar-menu><pf-sidebar-item href="#home" label="Home" active>${icon}</pf-sidebar-item><pf-sidebar-item href="#reports" label="Reports">${icon}</pf-sidebar-item></pf-sidebar-menu>
      <div slot="page-content" style="height:100%">
        <pf-sidebar id="story-details" side="right" mode="over" backdrop collapsible="offcanvas" label="Details" heading="Details" size="xs">
          <p style="margin:0">Details of the selected row.</p>
          <main slot="page-content" style="padding:1rem"><button type="button" data-sidebar="story-details">Open details</button><p>A nav on the left and a details rail on the right; opened over the page, the details make the nav inert too.</p></main>
        </pf-sidebar>
      </div>
    </pf-sidebar>
  </div>`,
};
