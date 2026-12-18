import React, { useState } from 'react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import '../../elements/components/pf-tabs';
import type { PfTabs, PfTabPanel } from '../../elements/components/pf-tabs';

afterEach(() => document.body.replaceChildren());

const settle = () =>
  act(async () => {
    for (let i = 0; i < 3; i++) {
      await Promise.all([...document.querySelectorAll('pf-tabs, pf-tab-panel')].map((el) => (el as PfTabs).updateComplete));
      await Promise.resolve();
    }
  });

const tabsOf = (host: Element) => [...host.shadowRoot!.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
const listOf = (host: Element) => host.shadowRoot!.querySelector<HTMLElement>('[role="tablist"]')!;
const panelOf = (host: Element) => host.shadowRoot!.querySelector<HTMLElement>('[role="tabpanel"]')!;
const panels = () => [...document.querySelectorAll<PfTabPanel>('pf-tab-panel')];

function Harness({ onChange, value }: { onChange?: (value: string) => void; value?: string }) {
  return (
    <pf-tabs label="Breakpoint" value={value} onpf-change={(e: CustomEvent<{ value: string }>) => onChange?.(e.detail.value)}>
      <pf-tab-panel value="sm" label="Small">Small controls</pf-tab-panel>
      <pf-tab-panel value="md" label="Medium" disabled>Medium controls</pf-tab-panel>
      <pf-tab-panel value="lg" label="Large">Large controls</pf-tab-panel>
    </pf-tabs>
  );
}

describe('pf-tabs', () => {
  it('renders a named tab list from its panels, the first selected, one Tab stop', async () => {
    const { container } = render(<Harness />);
    await settle();
    const host = container.querySelector('pf-tabs')!;
    expect(listOf(host).getAttribute('aria-label')).toBe('Breakpoint');
    const tabs = tabsOf(host);
    expect(tabs.map((t) => t.textContent)).toEqual(['Small', 'Medium', 'Large']);
    expect(tabs.map((t) => t.getAttribute('aria-selected'))).toEqual(['true', 'false', 'false']);
    expect(tabs.map((t) => t.tabIndex)).toEqual([0, -1, -1]);
    expect(tabs[1].disabled).toBe(true);
    expect(panels().map((p) => p.active)).toEqual([true, false, false]);
    expect(panelOf(host).getAttribute('aria-labelledby')).toBe(tabs[0].id);
    expect(panels()[0].activated).toBe(true);
    expect(panels()[2].activated).toBe(false);
  });

  it('selects on click and fires pf-change', async () => {
    const onChange = vi.fn();
    const { container } = render(<Harness onChange={onChange} />);
    await settle();
    const host = container.querySelector('pf-tabs')!;
    tabsOf(host)[2].click();
    await settle();
    expect(onChange).toHaveBeenCalledWith('lg');
    expect(host.getAttribute('value')).toBe('lg');
    expect(panels().map((p) => p.active)).toEqual([false, false, true]);
    expect(panels()[2].activated).toBe(true);
    expect(panelOf(host).getAttribute('aria-labelledby')).toBe(tabsOf(host)[2].id);
  });

  it('moves with arrow keys, Home and End, skipping disabled tabs, and focuses the tab', async () => {
    const onChange = vi.fn();
    const { container } = render(<Harness onChange={onChange} />);
    await settle();
    const host = container.querySelector('pf-tabs')!;
    fireEvent.keyDown(tabsOf(host)[0], { key: 'ArrowRight' });
    await settle();
    expect(onChange).toHaveBeenLastCalledWith('lg');
    expect(host.shadowRoot!.activeElement).toBe(tabsOf(host)[2]);
    fireEvent.keyDown(tabsOf(host)[2], { key: 'ArrowRight' });
    await settle();
    expect(onChange).toHaveBeenLastCalledWith('sm');
    fireEvent.keyDown(tabsOf(host)[0], { key: 'End' });
    await settle();
    expect(onChange).toHaveBeenLastCalledWith('lg');
    fireEvent.keyDown(tabsOf(host)[2], { key: 'Enter' });
    await settle();
    expect(onChange).toHaveBeenCalledTimes(3);
  });

  it('follows value set by the page, without firing pf-change', async () => {
    const onChange = vi.fn();
    const { container, rerender } = render(<Harness onChange={onChange} value="lg" />);
    await settle();
    expect(panels().map((p) => p.active)).toEqual([false, false, true]);
    rerender(<Harness onChange={onChange} value="sm" />);
    await settle();
    expect(panels().map((p) => p.active)).toEqual([true, false, false]);
    expect(onChange).not.toHaveBeenCalled();
    expect(container.querySelector('pf-tabs')).not.toBeNull();
  });

  it('starts on the panel marked active, and names panels without a value by position', async () => {
    const { container } = render(
      <pf-tabs label="Settings">
        <pf-tab-panel label="General">General</pf-tab-panel>
        <pf-tab-panel label="Advanced" active>Advanced</pf-tab-panel>
      </pf-tabs>,
    );
    await settle();
    const host = container.querySelector<PfTabs>('pf-tabs')!;
    expect(tabsOf(host).map((t) => t.getAttribute('aria-selected'))).toEqual(['false', 'true']);
    tabsOf(host)[0].click();
    await settle();
    expect(host.value).toBe('0');
  });

  it('adds a tab when the page adds a panel, and renames one when its label changes', async () => {
    function Growing() {
      const [extra, setExtra] = useState(false);
      return (
        <>
          <button onClick={() => setExtra(true)}>Add</button>
          <pf-tabs label="Tabs">
            <pf-tab-panel value="a" label={extra ? 'A!' : 'A'}>A</pf-tab-panel>
            {extra && <pf-tab-panel value="b" label="B">B</pf-tab-panel>}
          </pf-tabs>
        </>
      );
    }
    const { container } = render(<Growing />);
    await settle();
    const host = container.querySelector('pf-tabs')!;
    expect(tabsOf(host).map((t) => t.textContent)).toEqual(['A']);
    fireEvent.click(screen.getByText('Add'));
    await settle();
    // A new panel announces itself on its first update (happy-dom's slotchange is unreliable).
    expect(tabsOf(host).map((t) => t.textContent)).toEqual(['A!', 'B']);
    expect(panels().map((p) => p.active)).toEqual([true, false]);
  });
  it('marks a panel activated before pf-change, and fires pf-activate once, on its first selection', async () => {
    const { container } = render(<Harness />);
    await settle();
    const host = container.querySelector('pf-tabs')!;
    const order: string[] = [];
    host.addEventListener('pf-activate', (e) => order.push(`activate:${(e as CustomEvent).detail.value}`));
    host.addEventListener('pf-change', () => order.push(`change:activated=${panels()[2].activated}`));
    tabsOf(host)[2].click();
    await settle();
    tabsOf(host)[0].click();
    await settle();
    tabsOf(host)[2].click();
    await settle();
    expect(order).toEqual(['activate:lg', 'change:activated=true', 'change:activated=true', 'change:activated=true']);
  });

  it('a value set by the page after load shows and activates its panel', async () => {
    const { container } = render(<Harness />);
    await settle();
    const host = container.querySelector('pf-tabs')! as PfTabs;
    const activated = vi.fn();
    host.addEventListener('pf-activate', activated);
    host.value = 'lg';
    await settle();
    expect(panels()[2].active).toBe(true);
    expect(panels()[2].activated).toBe(true);
    expect(activated).toHaveBeenCalledTimes(1);
  });

  it('takes its tabs as data: panels match by value, and a tab needs no panel', async () => {
    const host = document.createElement('pf-tabs') as PfTabs;
    host.label = 'Filter';
    host.innerHTML = '<pf-tab-panel value="open">Open items</pf-tab-panel>';
    host.tabs = [
      { value: 'all', label: 'All' },
      { value: 'open', label: 'Open' },
      { value: 'closed', label: 'Closed', disabled: true },
    ];
    document.body.append(host);
    await settle();
    expect(tabsOf(host).map((t) => t.textContent)).toEqual(['All', 'Open', 'Closed']);
    expect(tabsOf(host)[2].disabled).toBe(true);
    // "All" has no panel: nothing is shown, and the tab controls nothing.
    expect(tabsOf(host)[0].hasAttribute('aria-controls')).toBe(false);
    expect(host.shadowRoot!.querySelector('.panel')!.hasAttribute('hidden')).toBe(true);
    expect(panels()[0].active).toBe(false);
    tabsOf(host)[1].click();
    await settle();
    expect(tabsOf(host)[1].getAttribute('aria-controls')).toBe('panel');
    expect(panels()[0].active).toBe(true);
    expect(panelOf(host).getAttribute('aria-labelledby')).toBe(tabsOf(host)[1].id);
  });

  it('hide-nav: no tab list, the page drives value', async () => {
    const { container } = render(
      <pf-tabs label="Steps" hide-nav value="b">
        <pf-tab-panel value="a">A</pf-tab-panel>
        <pf-tab-panel value="b">B</pf-tab-panel>
      </pf-tabs>,
    );
    await settle();
    const host = container.querySelector('pf-tabs')!;
    expect(host.hasAttribute('hide-nav')).toBe(true);
    expect(panels().map((p) => p.active)).toEqual([false, true]);
  });

  it('puts content slotted as tab-<value> inside that tab, after its label', async () => {
    const { container } = render(
      <pf-tabs label="Mail">
        <pf-tab-panel value="inbox" label="Inbox">Inbox</pf-tab-panel>
        <span slot="tab-inbox">3</span>
      </pf-tabs>,
    );
    await settle();
    const host = container.querySelector('pf-tabs')!;
    const slot = tabsOf(host)[0].querySelector('slot')!;
    expect(slot.name).toBe('tab-inbox');
    expect(tabsOf(host).length).toBe(1);
  });

  it('line: renders the indicator part', async () => {
    const { container } = render(
      <pf-tabs label="Views" variant="line">
        <pf-tab-panel value="a" label="A">A</pf-tab-panel>
      </pf-tabs>,
    );
    await settle();
    expect(container.querySelector('pf-tabs')!.shadowRoot!.querySelector('[part="indicator"]')).not.toBeNull();
  });
  it('tabs set after its panels connect start on their own first tab', async () => {
    const host = document.createElement('pf-tabs') as PfTabs;
    host.innerHTML = '<pf-tab-panel value="open">Open</pf-tab-panel>';
    document.body.append(host);
    await settle();
    expect(panels()[0].active).toBe(true);
    host.tabs = [{ value: 'all', label: 'All' }, { value: 'open', label: 'Open' }];
    await settle();
    expect(tabsOf(host).map((t) => t.getAttribute('aria-selected'))).toEqual(['true', 'false']);
    expect(panels()[0].active).toBe(false);
  });
});
