import React from 'react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import '../../elements/components/pf-chart';
import { paletteColor, type PfChart } from '../../elements/components/pf-chart';
import { arcPath, chartDataFromTable, extent, labelEvery, linePath, niceScale, niceStep, pieAngles, stack } from '../../elements/components/chart-math';

afterEach(() => document.body.replaceChildren());

const TABLE = `
  <table>
    <caption>Visits</caption>
    <thead><tr><th>Month</th><th>Organic</th><th data-color="hotpink">Social</th></tr></thead>
    <tbody>
      <tr><td>Jan</td><td>1,200</td><td>80</td></tr>
      <tr><td>Feb</td><td>1,500</td><td></td></tr>
      <tr><td>Mar</td><td>900</td><td>110</td></tr>
    </tbody>
  </table>`;

/** Mounts a chart at a fixed size (happy-dom doesn't lay out). */
const mount = async (attrs = '', markup = TABLE) => {
  document.body.innerHTML = `<pf-chart ${attrs}>${markup}</pf-chart>`;
  const el = document.querySelector('pf-chart') as PfChart;
  await el.updateComplete;
  el._width = 400;
  el._height = 200;
  await el.updateComplete;
  const root = el.shadowRoot!;
  const plot = root.querySelector<HTMLElement>('.plot')!;
  plot.getBoundingClientRect = () => ({ left: 0, top: 0, right: 400, bottom: 200, width: 400, height: 200, x: 0, y: 0, toJSON() {} });
  const key = async (k: string) => {
    plot.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
    await el.updateComplete;
  };
  return { el, root, plot, key };
};

describe('chart maths', () => {
  it('picks round steps and widens the scale to them, from zero', () => {
    expect(niceStep(100, 5)).toBe(20);
    expect(niceStep(7, 5)).toBe(2);
    expect(niceStep(0.9, 4)).toBe(0.25);
    expect(niceScale(3, 97, 5)).toEqual({ min: 0, max: 100, ticks: [0, 20, 40, 60, 80, 100] });
    expect(niceScale(-12, 30, 4).ticks).toEqual([-20, 0, 20, 40]);
    expect(niceScale(-12, 30, 8).ticks).toEqual([-20, -10, 0, 10, 20, 30]);
    expect(niceScale(5, 5).ticks).toEqual([0, 1, 2, 3, 4, 5]);
    expect(niceScale(0, 0).max).toBe(1);
    expect(niceScale(40, 60, 4, false)).toEqual({ min: 40, max: 60, ticks: [40, 45, 50, 55, 60] });
  });

  it('stacks positives up and negatives down; missing values take no room', () => {
    const series = [
      { name: 'a', values: [2, -1, null] },
      { name: 'b', values: [3, -2, 4] },
    ];
    expect(stack(series, 3)).toEqual([
      [[0, 2], [0, -1], [0, 0]],
      [[2, 5], [-1, -3], [0, 4]],
    ]);
    expect(extent(series, 3, true)).toEqual([-3, 5]);
    expect(extent(series, 3, false)).toEqual([-2, 4]);
    expect(extent([], 0, false)).toEqual([0, 0]);
  });

  it('splits a pie by share; negatives and gaps take no room', () => {
    const angles = pieAngles([1, 3, null, -2]);
    expect(angles[0][1]).toBeCloseTo(Math.PI / 2);
    expect(angles[1][1]).toBeCloseTo(Math.PI * 2);
    expect(angles[2][0]).toBe(angles[2][1]);
    expect(arcPath(50, 50, 40, 0, 0, Math.PI / 2)).toBe('M50.00 10.00 A40 40 0 0 1 90.00 50.00 L50 50 Z');
    // A full ring is drawn as two halves.
    expect(arcPath(50, 50, 40, 20, 0, Math.PI * 2).match(/M/g)).toHaveLength(2);
  });

  it('breaks lines at gaps and thins crowded labels', () => {
    expect(linePath([{ x: 0, y: 0 }, { x: 1, y: 1 }, null, { x: 3, y: 3 }])).toBe('M0.00 0.00 L1.00 1.00 M3.00 3.00');
    expect(labelEvery(12, 300, 50)).toBe(2);
    expect(labelEvery(3, 300, 50)).toBe(1);
  });

  it('reads labels and series from a table', () => {
    document.body.innerHTML = TABLE;
    const data = chartDataFromTable(document.querySelector('table')!);
    expect(data.caption).toBe('Visits');
    expect(data.labels).toEqual(['Jan', 'Feb', 'Mar']);
    expect(data.series).toEqual([
      { name: 'Organic', values: [1200, 1500, 900] },
      { name: 'Social', values: [80, null, 110], color: 'hotpink' },
    ]);
  });
});

describe('pf-chart', () => {
  it('keeps its table in the server HTML', () => {
    expect(renderToString(<pf-chart type="line"><table><tbody><tr><td>A</td><td>1</td></tr></tbody></table></pf-chart>)).toBe(
      '<pf-chart type="line"><table><tbody><tr><td>A</td><td>1</td></tr></tbody></table></pf-chart>',
    );
  });

  it('is a named, focusable chart with its data as a table for screen readers', async () => {
    const { root, plot } = await mount();
    expect(plot.getAttribute('role')).toBe('img');
    expect(plot.getAttribute('aria-roledescription')).toBe('chart');
    expect(plot.getAttribute('aria-label')).toBe('Visits. Bar chart, 3 labels, 2 series');
    expect(plot.tabIndex).toBe(0);
    const table = root.querySelector('table.sr')!;
    expect(table.querySelector('caption')!.textContent).toBe('Visits');
    expect([...table.querySelectorAll('tbody tr')].map((tr) => [...tr.children].map((c) => c.textContent!.trim()).join(' '))).toEqual([
      `Jan ${(1200).toLocaleString()} 80`,
      `Feb ${(1500).toLocaleString()} –`,
      'Mar 900 110',
    ]);
  });

  it('draws a bar per value, grouped, with a legend for more than one series', async () => {
    const { root } = await mount();
    expect(root.querySelectorAll('rect.bar')).toHaveLength(5); // Feb has no Social value
    const legend = [...root.querySelectorAll('.legend button')];
    expect(legend.map((b) => b.textContent!.trim())).toEqual(['Organic', 'Social']);
    expect(root.querySelector('svg g[fill="hotpink"]')).not.toBeNull();
    // Value axis ticks are round, from zero.
    const ticks = [...root.querySelectorAll('svg text[text-anchor="end"]')].map((t) => t.textContent);
    expect(ticks[0]).toBe('0');
  });

  it('draws lines with a break at a gap, and areas', async () => {
    const { el, root } = await mount('type="line"');
    const paths = [...root.querySelectorAll('path.line')].map((p) => p.getAttribute('d')!);
    expect(paths).toHaveLength(2);
    expect(paths[1].match(/M/g)).toHaveLength(2);
    el.type = 'area';
    await el.updateComplete;
    expect(root.querySelectorAll('path.area')).toHaveLength(3); // Organic, and Social's two runs
  });

  it('moves between labels with the keys, announcing the values, and selects with Enter', async () => {
    const { el, root, key } = await mount('type="line"');
    const onSelect = vi.fn();
    el.addEventListener('pf-select-point', (e) => onSelect((e as CustomEvent).detail));
    await key('ArrowRight');
    expect(el._active).toBe(0);
    expect(root.querySelector('[role="status"]')!.textContent).toBe(`Jan: Organic ${(1200).toLocaleString()}, Social 80`);
    expect(root.querySelector('.tooltip strong')!.textContent).toBe('Jan');
    await key('End');
    expect(el._active).toBe(2);
    await key('ArrowRight');
    expect(el._active).toBe(2);
    await key('Home');
    await key('Enter');
    expect(onSelect).toHaveBeenCalledWith({ index: 0, label: 'Jan', values: [{ series: 'Organic', value: 1200 }, { series: 'Social', value: 80 }] });
    await key('Escape');
    expect(root.querySelector('.tooltip')).toBeNull();
  });

  it('shows the tooltip for the label under the pointer', async () => {
    const { root, plot } = await mount();
    plot.dispatchEvent(new PointerEvent('pointermove', { clientX: 380, clientY: 100, bubbles: true }));
    await (root.host as PfChart).updateComplete;
    expect(root.querySelector('.tooltip strong')!.textContent).toBe('Mar');
    plot.dispatchEvent(new PointerEvent('pointerleave'));
    await (root.host as PfChart).updateComplete;
    expect(root.querySelector('.tooltip')).toBeNull();
  });

  it('hides and shows series from the legend, keeping one', async () => {
    const { el, root } = await mount();
    const onToggle = vi.fn();
    el.addEventListener('pf-toggle-series', (e) => onToggle((e as CustomEvent).detail));
    const [organic, social] = root.querySelectorAll<HTMLButtonElement>('.legend button');
    organic.click();
    await el.updateComplete;
    expect(organic.getAttribute('aria-pressed')).toBe('false');
    expect(root.querySelectorAll('rect.bar')).toHaveLength(2);
    expect(onToggle).toHaveBeenCalledWith({ series: 'Organic', visible: false });
    social.click();
    await el.updateComplete;
    expect(social.getAttribute('aria-pressed')).toBe('true');
    organic.click();
    await el.updateComplete;
    expect(root.querySelectorAll('rect.bar')).toHaveLength(5);
  });

  it('stacks bars, and lays them across with horizontal', async () => {
    const { el, root } = await mount('stacked');
    const [jan1, , , jan2] = [...root.querySelectorAll<SVGRectElement>('rect.bar')];
    // The second series' Jan bar sits on top of the first's.
    expect(Number(jan2.getAttribute('y')) + Number(jan2.getAttribute('height'))).toBeCloseTo(Number(jan1.getAttribute('y')), 0);
    el.horizontal = true;
    await el.updateComplete;
    expect(root.querySelector('rect.bar')!.getAttribute('style')).toContain('transform-origin: left');
  });

  it('draws a donut from the first series, its total in the middle, with shares in the tooltip', async () => {
    const { el, root, key } = await mount('type="donut" currency="USD"', `
      <table><thead><tr><th>Area</th><th>Spend</th></tr></thead>
      <tbody><tr><td>People</td><td>$300</td></tr><tr><td>Tools</td><td>$100</td></tr></tbody></table>`);
    expect(root.querySelectorAll('path.slice')).toHaveLength(2);
    expect(root.querySelector('.center-value')!.textContent).toContain('400');
    expect([...root.querySelectorAll('.legend button')].map((b) => b.textContent!.trim())).toEqual(['People', 'Tools']);
    await key('ArrowRight');
    expect(root.querySelector('[role="status"]')!.textContent).toMatch(/^People: .*300.*, 75%$/);
    // Hiding a slice skips it with the keys.
    root.querySelectorAll<HTMLButtonElement>('.legend button')[1].click();
    await el.updateComplete;
    expect(root.querySelectorAll('path.slice')).toHaveLength(1);
    await key('ArrowRight');
    expect(el._active).toBe(0);
  });

  it('formats values with a unit, and draws a bare sparkline from data set by script', async () => {
    const { el, root } = await mount('type="line" sparkline unit="%"', '');
    el.data = { labels: ['a', 'b', 'c'], series: [{ name: 's', values: [40, 55, 50] }] };
    await el.updateComplete;
    expect(el.format(12.5)).toBe('12.5%');
    expect(root.querySelectorAll('path.line')).toHaveLength(1);
    expect(root.querySelector('.legend')).toBeNull();
    expect(root.querySelector('svg text')).toBeNull();
    expect(root.querySelector('.plot')!.hasAttribute('tabindex')).toBe(false);
  });
});

describe('pf-chart, more', () => {
  const DATES = `<table><thead><tr><th>Day</th><th>Latency</th></tr></thead><tbody>
    <tr><td>2026-03-01</td><td>120</td></tr><tr><td>2026-03-02</td><td>180</td></tr>
    <tr><td>2026-03-03</td><td>90</td></tr><tr><td>2026-03-04</td><td>240</td></tr></tbody></table>`;

  it('draws thresholds: across at one value, through per-label values, in the legend, the table and the announcement', async () => {
    const { el, root, key } = await mount(`type="line" thresholds='[{"label":"Target","value":2000,"color":"red"},{"label":"Limit","value":[100,150,null],"stepped":true,"dashed":false}]'`);
    const rules = root.querySelectorAll('.threshold');
    expect(rules).toHaveLength(2);
    expect(rules[0].tagName.toLowerCase()).toBe('line');
    expect(rules[0].classList.contains('dashed')).toBe(true);
    expect(rules[1].getAttribute('d')).toMatch(/^M[\d.]+,[\d.]+H[\d.]+V[\d.]+H[\d.]+$/);
    expect(rules[1].classList.contains('dashed')).toBe(false);
    // The scale reaches the line above the data.
    expect([...root.querySelectorAll('svg text')].map((t) => t.textContent)).toContain('Target');
    expect([...root.querySelectorAll('.legend .item')].map((i) => i.textContent!.trim())).toEqual(['Target', 'Limit']);
    expect([...root.querySelectorAll('table.sr thead th')].map((th) => th.textContent)).toEqual(['Organic', 'Social', 'Target', 'Limit']);
    await key('ArrowRight');
    expect(root.querySelector('[role="status"]')!.textContent).toBe('Jan: Organic 1,200, Social 80 (Target 2,000, Limit 100)');
    expect(el.thresholds[0].label).toBe('Target');
  });

  it('formats date labels and draws only the range between x-min and x-max', async () => {
    const { el, root } = await mount('type="line" label-format="date" x-min="2026-03-02" x-max="2026-03-03" lang="en-US"', DATES);
    expect([...root.querySelectorAll('table.sr tbody th')].map((th) => th.textContent)).toEqual(['Mar 2', 'Mar 3']);
    expect(el.data.labels).toHaveLength(4);
    el.xMin = undefined;
    await el.updateComplete;
    expect(root.querySelectorAll('table.sr tbody tr')).toHaveLength(3);
  });

  it('picks colours from the palette, or the status for every series', async () => {
    expect(paletteColor('status', 2, 4)).toContain('--pf-chart-status-bad');
    expect(paletteColor('alert', 0, 3)).toContain('--pf-chart-alert-1');
    expect(paletteColor('sequential', 0, 3)).toContain('100%');
    expect(paletteColor('sequential', 2, 3)).toContain('30%');
    const { root } = await mount('type="line" status="warning" legend="none"', DATES);
    expect(root.querySelector('.line')!.getAttribute('stroke')).toContain('--pf-chart-status-warning');
  });

  it('a donut takes its middle text, cutout and segment gap; the legend can sit at the side', async () => {
    const { root } = await mount('type="donut" center-value="99.9%" center-text="Uptime" cutout="80" segment-gap="0" legend="right"');
    expect(root.querySelector('.center-value')!.textContent).toBe('99.9%');
    expect(root.querySelector('.center-text')!.textContent).toBe('Uptime');
    expect(root.querySelector<SVGPathElement>('.slice')!.getAttribute('style')).toContain('stroke-width: 0px');
    expect(root.querySelector('.frame')!.classList.contains('side')).toBe(true);
    expect(root.querySelector('.frame')!.lastElementChild!.classList.contains('legend')).toBe(true);
  });

  it('points: none hides the dots; always shows them on a sparkline too', async () => {
    const none = await mount('type="line" points="none"');
    expect(none.root.querySelectorAll('.dot')).toHaveLength(0);
    const spark = await mount('type="line" sparkline points="always"', DATES);
    expect(spark.root.querySelectorAll('.dot')).toHaveLength(4);
  });

  it('reflects its height preset', async () => {
    const { el } = await mount('height="sm"');
    expect(el.getAttribute('height')).toBe('sm');
  });
});
