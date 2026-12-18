import React from 'react';
import { afterEach, describe, it, expect } from 'vitest';
import { renderToString } from 'react-dom/server';
import '../../elements/components/pf-gauge';
import '../../elements/components/pf-trend';
import type { PfGauge } from '../../elements/components/pf-gauge';
import type { PfTrend } from '../../elements/components/pf-trend';

afterEach(() => document.body.replaceChildren());

const mount = async <T extends HTMLElement & { updateComplete: Promise<boolean> }>(markup: string, tag: string) => {
  document.body.innerHTML = markup;
  const el = document.querySelector(tag) as T;
  await el.updateComplete;
  return { el, root: el.shadowRoot! };
};

describe('pf-gauge', () => {
  it('renders as a tag on the server', () => {
    expect(renderToString(<pf-gauge value={72} label="CPU" />)).toBe('<pf-gauge value="72" label="CPU"></pf-gauge>');
  });

  it('is a named meter with its value, range and status as text', async () => {
    const { root } = await mount<PfGauge>('<pf-gauge value="72" unit="%" center-text="CPU" status="warning"></pf-gauge>', 'pf-gauge');
    const meter = root.querySelector('[role="meter"]')!;
    expect(meter.getAttribute('aria-label')).toBe('CPU');
    expect(meter.getAttribute('aria-valuenow')).toBe('72');
    expect(meter.getAttribute('aria-valuemin')).toBe('0');
    expect(meter.getAttribute('aria-valuemax')).toBe('100');
    expect(meter.getAttribute('aria-valuetext')).toBe('72 %, Warning');
    expect(root.querySelector('.value-text')!.textContent).toBe('72%');
    expect(root.querySelector('.center-text')!.textContent).toBe('CPU');
    expect(root.querySelector<SVGPathElement>('[part="value"]')!.getAttribute('style')).toContain('--pf-chart-status-warning');
  });

  it('clamps to the range, draws no value arc at the minimum, and a zone per threshold band', async () => {
    const { el, root } = await mount<PfGauge>('<pf-gauge value="140" min="0" max="120" thresholds="60, 90" label="Load"></pf-gauge>', 'pf-gauge');
    expect(el.fraction).toBe(1);
    expect(root.querySelector('[role="meter"]')!.getAttribute('aria-valuenow')).toBe('120');
    expect(root.querySelectorAll('[part="zones"] path')).toHaveLength(3);
    el.value = -5;
    await el.updateComplete;
    expect(el.fraction).toBe(0);
    expect(root.querySelector('[part="value"]')).toBeNull();
    el.thresholds = [];
    await el.updateComplete;
    expect(root.querySelector('[part="zones"]')).toBeNull();
  });

  it('a centre value replaces the number; thresholds read from JSON too', async () => {
    const { el, root } = await mount<PfGauge>('<pf-gauge value="0.5" max="1" center-value="Half" thresholds="[0.25]"></pf-gauge>', 'pf-gauge');
    expect(root.querySelector('.value-text')!.textContent).toBe('Half');
    expect(el.thresholds).toEqual([0.25]);
    expect(el.fraction).toBe(0.5);
  });
});

describe('pf-trend', () => {
  it('shows the value, the change derived from the series, and says both', async () => {
    const { el, root } = await mount<PfTrend>('<pf-trend lang="en" label="Latency" value="182" unit="ms" data="120, 150, 140, 182"></pf-trend>', 'pf-trend');
    expect(el.change).toBe(62);
    expect(el.regression).toBe(true);
    expect(root.querySelector('[part="value"]')!.textContent).toBe('182ms');
    const delta = root.querySelector('[part="delta"]')!;
    expect(delta.textContent!.trim()).toBe('+62ms');
    expect(delta.classList.contains('bad')).toBe(true);
    expect(root.querySelector('.sr')!.textContent).toBe('Latency: 182 ms, up 62ms, worse');
    expect(root.querySelector('[role="group"]')!.getAttribute('aria-label')).toBe('Latency');
    expect(root.querySelector('.line')).not.toBeNull();
  });

  it('a set delta and up-is-good: a fall reads as worse; 0 hides it; area mode and status colour', async () => {
    const { el, root } = await mount<PfTrend>('<pf-trend lang="en" value="97" unit="%" delta="-2" delta-direction="up-is-good" data="[99, 98, 97]" mode="area" status="good"></pf-trend>', 'pf-trend');
    expect(root.querySelector('[part="delta"]')!.classList.contains('bad')).toBe(true);
    expect(root.querySelector('.area')).not.toBeNull();
    expect(root.querySelector('.line')!.getAttribute('stroke')).toContain('--pf-chart-status-good');
    el.delta = 0;
    await el.updateComplete;
    expect(root.querySelector('[part="delta"]')).toBeNull();
  });

  it('no sparkline with fewer than two values', async () => {
    const { root } = await mount<PfTrend>('<pf-trend value="5" data="5"></pf-trend>', 'pf-trend');
    expect(root.querySelector('[part="sparkline"]')).toBeNull();
  });
});
