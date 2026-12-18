import React from 'react';
import { afterEach, describe, it, expect } from 'vitest';
import { renderToString } from 'react-dom/server';
import '../../elements/components/pf-health-dot';
import '../../elements/components/pf-signal-strength';
import '../../elements/components/pf-status-bar';
import type { PfHealthDot } from '../../elements/components/pf-health-dot';
import { signalLevel, type PfSignalStrength } from '../../elements/components/pf-signal-strength';
import { inkFor, type PfStatusBar } from '../../elements/components/pf-status-bar';

afterEach(() => document.body.replaceChildren());

const mount = async <T extends HTMLElement & { updateComplete: Promise<boolean> }>(markup: string, tag: string) => {
  document.body.innerHTML = markup;
  const el = document.querySelector(tag) as T;
  await el.updateComplete;
  return { el, root: el.shadowRoot! };
};

describe('pf-health-dot', () => {
  it('a shape per state, named by the state or its label', async () => {
    const { el, root } = await mount<PfHealthDot>('<pf-health-dot></pf-health-dot>', 'pf-health-dot');
    const img = () => root.querySelector('[role="img"]')!;
    expect(img().getAttribute('aria-label')).toBe('Healthy');
    expect(root.querySelector('circle')).not.toBeNull();
    el.status = 'warn';
    await el.updateComplete;
    expect(el.state).toBe('warning');
    expect(img().getAttribute('aria-label')).toBe('Warning');
    expect(root.querySelector('path.warning')).not.toBeNull();
    el.status = 'bad';
    el.label = 'Gateway down';
    await el.updateComplete;
    expect(root.querySelector('path.bad')).not.toBeNull();
    expect(img().getAttribute('aria-label')).toBe('Gateway down');
  });

  it('a ring for disabled, and a named bar with display="bar"', async () => {
    const { el, root } = await mount<PfHealthDot>('<pf-health-dot status="disabled"></pf-health-dot>', 'pf-health-dot');
    expect(root.querySelector('circle.disabled')).not.toBeNull();
    expect(root.querySelector('[role="img"]')!.getAttribute('aria-label')).toBe('Disabled');
    el.display = 'bar';
    el.status = 'bad';
    await el.updateComplete;
    expect(root.querySelector('svg')).toBeNull();
    const bar = root.querySelector('.bar.bad')!;
    expect(bar.getAttribute('role')).toBe('img');
    expect(bar.getAttribute('aria-label')).toBe('Critical');
  });
});

describe('pf-signal-strength', () => {
  it('counts the thresholds met, at most four; no value is no signal', () => {
    expect(signalLevel(-90)).toBe(0);
    expect(signalLevel(-85)).toBe(1);
    expect(signalLevel(-70)).toBe(2);
    expect(signalLevel(-62)).toBe(3);
    expect(signalLevel(-40)).toBe(4);
    expect(signalLevel(undefined)).toBe(0);
    expect(signalLevel(-70, [-90, -80, -72, -71])).toBe(4);
  });

  it('fills bars by level in the level colour, names itself, and shows the value when asked', async () => {
    const { el, root } = await mount<PfSignalStrength>('<pf-signal-strength rssi="-62 dBm" show-value>Office AP</pf-signal-strength>', 'pf-signal-strength');
    expect(el.rssi).toBe(-62);
    const svg = root.querySelector('[role="img"]')!;
    expect(svg.getAttribute('aria-label')).toBe('Signal strength: Good, -62 dBm');
    expect(root.querySelectorAll('rect.on.good')).toHaveLength(3);
    expect(root.querySelector('[part="value"]')!.textContent).toBe('-62 dBm');
    el.rssi = -80;
    await el.updateComplete;
    expect(root.querySelectorAll('rect.on.poor')).toHaveLength(1);
    el.rssi = undefined;
    await el.updateComplete;
    expect(svg.getAttribute('aria-label')).toBe('Signal strength: No signal');
    expect(root.querySelector('[part="value"]')).toBeNull();
  });

  it('takes its own thresholds', async () => {
    const { el } = await mount<PfSignalStrength>('<pf-signal-strength rssi="-70" thresholds="-90, -80, -75, -72"></pf-signal-strength>', 'pf-signal-strength');
    expect(el.level).toBe(4);
  });
});

describe('pf-status-bar', () => {
  it('keeps its data in the server HTML', () => {
    expect(renderToString(<pf-status-bar label="Devices"><data value="62">Online</data></pf-status-bar>)).toBe(
      '<pf-status-bar label="Devices"><data value="62">Online</data></pf-status-bar>',
    );
  });

  it('a segment per <data> by share, each an image with its label and share', async () => {
    const { root } = await mount<PfStatusBar>(`<pf-status-bar label="Devices">
      <data value="62" data-color="#16a34a">Online</data><data value="30" data-value="12 devices">Offline</data><data value="0">Unknown</data><data value="8">Other</data></pf-status-bar>`, 'pf-status-bar');
    const segments = [...root.querySelectorAll<HTMLElement>('[part="segment"]')];
    expect(segments.map((s) => s.getAttribute('aria-label'))).toEqual(['Online: 62%', 'Offline: 12 devices', 'Other: 8%']);
    expect(segments[0].style.flex).toBe('62 1 0px');
    expect(segments[0].style.background).toMatch(/#16a34a|22, 163, 74/);
    expect(root.querySelector('[part="bar"]')!.getAttribute('aria-label')).toBe('Devices');
  });

  it('a hovered segment gets its tooltip; summary lists them all; focus shows the summary', async () => {
    const { el, root } = await mount<PfStatusBar>('<pf-status-bar><data value="75">Used</data><data value="25">Free</data></pf-status-bar>', 'pf-status-bar');
    const segments = [...root.querySelectorAll<HTMLElement>('[part="segment"]')];
    segments[1].dispatchEvent(new Event('pointerenter'));
    await el.updateComplete;
    const tip = () => root.querySelector<HTMLElement>('[part="tooltip"]');
    expect(tip()!.textContent!.trim()).toBe('Free: 25%');
    expect(tip()!.style.left).toBe('87.5%');
    el.tooltipMode = 'summary';
    await el.updateComplete;
    expect(tip()!.querySelectorAll('div')).toHaveLength(2);
    root.querySelector('[part="bar"]')!.dispatchEvent(new Event('pointerleave'));
    el.tooltipMode = 'segment';
    await el.updateComplete;
    expect(tip()).toBeNull();
    root.querySelector('[part="bar"]')!.dispatchEvent(new Event('focus'));
    await el.updateComplete;
    expect(tip()!.querySelectorAll('div')).toHaveLength(2);
  });

  it('segments from script; values inside in a readable ink; no tooltip and no tab stop with no-tooltip', async () => {
    const { el, root } = await mount<PfStatusBar>('<pf-status-bar show-values no-tooltip segment-gap="2"></pf-status-bar>', 'pf-status-bar');
    el.segments = [{ percentage: 50, label: 'A', color: '#fde047' }, { percentage: 50, label: 'B', color: '#1e3a8a' }];
    await el.updateComplete;
    const segments = [...root.querySelectorAll<HTMLElement>('[part="segment"]')];
    expect(segments.map((s) => s.textContent!.trim())).toEqual(['A: 50%', 'B: 50%']);
    expect(segments[0].style.color).toMatch(/#111|17, 17, 17/);
    expect(root.querySelector('[part="bar"]')!.hasAttribute('tabindex')).toBe(false);
    expect(inkFor('#fff')).toBe('#111');
    expect(inkFor('rgb(0, 0, 0)')).toBe('#fff');
    expect(inkFor('var(--x)')).toBe('#fff');
  });
});

describe('status values for pf-table', () => {
  it('health dot reads as its name, signal strength as its dBm', async () => {
    await import('../../elements/components/pf-signal-strength');
    document.body.innerHTML = '<pf-health-dot status="bad"></pf-health-dot><pf-health-dot label="Gateway down"></pf-health-dot><pf-signal-strength rssi="-62 dBm"></pf-signal-strength><pf-signal-strength></pf-signal-strength>';
    const els = [...document.body.children] as (HTMLElement & { textValue: string; updateComplete: Promise<unknown> })[];
    await Promise.all(els.map((el) => el.updateComplete));
    expect(els.map((el) => el.textValue)).toEqual(['Critical', 'Gateway down', '-62', '']);
    const cellValue = (tag: string) => (customElements.get(tag) as unknown as { cellValue?: string }).cellValue;
    expect([cellValue('pf-health-dot'), cellValue('pf-signal-strength')]).toEqual(['status', 'rssi']);
  });
});
