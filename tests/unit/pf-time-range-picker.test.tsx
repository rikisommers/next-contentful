import React from 'react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import '../../elements/components/pf-time-range-picker';
import type { PfTimeRangePicker } from '../../elements/components/pf-time-range-picker';
import {
  formatRange,
  fromLocalInput,
  intervalValue,
  isPreset,
  presetLabel,
  rangeError,
  resolveRange,
  toLocalInput,
  valueLabel,
} from '../../elements/components/time-range';

afterEach(() => document.body.replaceChildren());

const NOW = new Date(2026, 11, 16, 14, 30);

describe('time ranges', () => {
  it('names and resolves presets relative to now', () => {
    expect(presetLabel('15m')).toBe('Last 15 minutes');
    expect(presetLabel('1h')).toBe('Last hour');
    expect(presetLabel('2w')).toBe('Last 2 weeks');
    expect(presetLabel('today')).toBe('Today');
    expect(isPreset('0m')).toBe(false);
    expect(resolveRange('24h', NOW)).toEqual({ start: new Date(2026, 11, 15, 14, 30), end: NOW });
    expect(resolveRange('today', NOW)).toEqual({ start: new Date(2026, 11, 16), end: NOW });
    expect(resolveRange('yesterday', NOW)).toEqual({ start: new Date(2026, 11, 15), end: new Date(2026, 11, 16) });
  });

  it('reads and writes absolute ranges as local ISO intervals', () => {
    const range = { start: new Date(2026, 0, 2, 9, 5), end: new Date(2026, 0, 3, 17, 0) };
    expect(toLocalInput(range.start)).toBe('2026-01-02T09:05');
    expect(intervalValue(range)).toBe('2026-01-02T09:05/2026-01-03T17:00');
    expect(resolveRange('2026-01-02T09:05/2026-01-03T17:00')).toEqual(range);
    expect(fromLocalInput('2026-02-30T10:00')).toBeNull();
    expect(resolveRange('2026-01-03T09:00/2026-01-02T09:00')).toBeNull();
    expect(resolveRange('nonsense')).toBeNull();
  });

  it('explains what is wrong with a custom range', () => {
    const a = new Date(2026, 0, 1, 9);
    const b = new Date(2026, 0, 1, 10);
    expect(rangeError(null, b)).toBe('Enter a start.');
    expect(rangeError(b, a)).toBe('The end must be after the start.');
    expect(rangeError(a, b, b)).toMatch(/^The start can't be before/);
    expect(rangeError(a, b)).toBeNull();
  });

  it('labels values', () => {
    const range = { start: new Date(2026, 0, 2, 9, 0), end: new Date(2026, 0, 2, 17, 0) };
    expect(formatRange(range, 'en-US').replace(/\s/g, ' ')).toBe('Jan 2, 2026, 9:00 AM – 5:00 PM');
    expect(valueLabel('7d', [{ value: '7d', label: 'This week-ish' }])).toBe('This week-ish');
    expect(valueLabel('30d', [])).toBe('Last 30 days');
  });
});

const mount = async (attrs = '', markup = '<option value="1h">Last hour</option><option value="24h" selected>Last day</option><option value="7d"></option>') => {
  document.body.innerHTML = `<form><pf-time-range-picker label="Period" name="period" ${attrs}>${markup}</pf-time-range-picker></form>`;
  const el = document.querySelector('pf-time-range-picker') as PfTimeRangePicker;
  await el.updateComplete;
  const root = el.shadowRoot!;
  const panel = root.querySelector<HTMLElement>('.panel')!;
  panel.showPopover = vi.fn();
  panel.hidePopover = vi.fn();
  const trigger = root.querySelector<HTMLButtonElement>('.trigger')!;
  const presets = () => [...root.querySelectorAll<HTMLButtonElement>('.preset')];
  const open = async () => {
    trigger.click();
    await el.updateComplete;
    await el.updateComplete;
  };
  return { el, root, panel, trigger, presets, open };
};

describe('pf-time-range-picker', () => {
  it('keeps its presets in the server HTML', () => {
    expect(renderToString(<pf-time-range-picker label="Period"><option value="1h">Last hour</option></pf-time-range-picker>)).toBe(
      '<pf-time-range-picker label="Period"><option value="1h">Last hour</option></pf-time-range-picker>',
    );
  });

  it('shows the selected preset on a labelled button', async () => {
    const { el, root, trigger, presets } = await mount();
    expect(el.value).toBe('24h');
    expect(trigger.textContent).toContain('Last day');
    expect(trigger.getAttribute('aria-labelledby')).toBe('label value');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(presets().map((b) => b.textContent)).toEqual(['Last hour', 'Last day', 'Last 7 days']);
    expect(presets()[1].getAttribute('aria-pressed')).toBe('true');
    expect(root.querySelector('.summary')!.textContent).toMatch(/^Last day: /);
  });

  it('offers the common presets within 7 days when the page writes none', async () => {
    const { presets, el } = await mount('', '');
    expect(el.rangeLimit).toBe(7);
    expect(presets().map((b) => b.textContent)).toEqual(['Last 15 minutes', 'Last hour', 'Last 24 hours', 'Last 7 days', 'Today', 'Yesterday']);
    expect(el.value).toBe('15m');
    el.rangeLimit = 0;
    await el.updateComplete;
    expect(presets().map((b) => b.textContent)).toContain('Last 30 days');
  });

  it('opens on the button, chooses a preset and closes, firing pf-change', async () => {
    const { el, panel, trigger, presets, open } = await mount();
    const onChange = vi.fn();
    el.addEventListener('pf-change', (e) => onChange((e as CustomEvent).detail));
    await open();
    expect(panel.showPopover).toHaveBeenCalled();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(el.hasAttribute('open')).toBe(true);
    presets()[0].click();
    await el.updateComplete;
    expect(el.value).toBe('1h');
    expect(panel.hidePopover).toHaveBeenCalled();
    expect(el.hasAttribute('open')).toBe(false);
    const detail = onChange.mock.calls[0][0];
    expect(detail).toMatchObject({ value: '1h', label: 'Last hour' });
    expect(new Date(detail.end).getTime() - new Date(detail.start).getTime()).toBe(3_600_000);
  });

  it('moves through the presets with the arrow keys', async () => {
    const { root, presets, open } = await mount();
    await open();
    presets()[1].focus();
    presets()[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, composed: true }));
    expect(root.activeElement).toBe(presets()[2]);
    presets()[2].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, composed: true }));
    expect(root.activeElement).toBe(presets()[0]);
  });

  it('applies a custom range, and explains an invalid one', async () => {
    const { el, root, trigger, open } = await mount('max="2026-12-31T23:59" range-limit="0"');
    await open();
    const from = root.querySelector<HTMLInputElement>('#from')!;
    const to = root.querySelector<HTMLInputElement>('#to')!;
    const type = async (input: HTMLInputElement, value: string) => {
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
      await el.updateComplete;
    };
    await type(from, '2026-12-02T09:00');
    await type(to, '2026-12-01T17:00');
    root.querySelector<HTMLButtonElement>('.custom .apply')!.click();
    await el.updateComplete;
    expect(root.querySelector('.error')!.textContent).toBe('The end must be after the start.');
    expect(to.getAttribute('aria-invalid')).toBe('true');
    expect(el.value).toBe('24h');
    await type(to, '2026-12-03T17:00');
    root.querySelector<HTMLButtonElement>('.custom .apply')!.click();
    await el.updateComplete;
    expect(el.value).toBe('2026-12-02T09:00/2026-12-03T17:00');
    expect(trigger.textContent).toMatch(/Dec 2.*9:00.*Dec 3.*5:00/);
    expect(el.range).toEqual({ start: new Date(2026, 11, 2, 9), end: new Date(2026, 11, 3, 17) });
  });

  it('takes an absolute value from the page, and resets with its form', async () => {
    const { el } = await mount('value="2026-01-01T00:00/2026-01-02T00:00"');
    expect(el.value).toBe('2026-01-01T00:00/2026-01-02T00:00');
    el.value = '7d';
    el.formResetCallback();
    expect(el.value).toBe('2026-01-01T00:00/2026-01-02T00:00');
  });

  it('can offer presets only', async () => {
    const { root } = await mount('no-custom');
    expect(root.querySelector('.custom')).toBeNull();
  });
});

describe('time ranges: months, years, all time, ends at now, whole days', () => {
  it('months and years go by the calendar; all time starts at the limit or 1985', () => {
    expect(presetLabel('3mo')).toBe('Last 3 months');
    expect(presetLabel('1y')).toBe('Last year');
    expect(presetLabel('all')).toBe('All time');
    expect(resolveRange('1mo', new Date(2026, 2, 31))!.start).toEqual(new Date(2026, 1, 28));
    expect(resolveRange('2y', NOW)!.start).toEqual(new Date(2024, 11, 16, 14, 30));
    expect(resolveRange('all', NOW)!.start).toEqual(new Date(1985, 0, 1));
    expect(resolveRange('all', NOW, new Date(2026, 11, 9))!.start).toEqual(new Date(2026, 11, 9));
  });

  it('an end of now is now; dates alone include the end day', () => {
    expect(resolveRange('2026-12-10T08:00/now', NOW)).toEqual({ start: new Date(2026, 11, 10, 8), end: NOW });
    expect(resolveRange('2026-12-01/2026-12-03', NOW)).toEqual({ start: new Date(2026, 11, 1), end: new Date(2026, 11, 4) });
    expect(valueLabel('2026-12-01/2026-12-03', [])).toMatch(/Dec 1.*3, 2026/);
    expect(valueLabel('2026-12-10T08:00/now', [])).toMatch(/Dec 10, 2026.*8:00.*– Now$/);
  });

  it('a range shorter than the shortest is refused', () => {
    expect(rangeError(new Date(2026, 0, 1, 9), new Date(2026, 0, 1, 9, 2), null, null, 300)).toBe('The range must be at least 5 minutes.');
  });
});

describe('pf-time-range-picker: limits, typed ranges and the buttons variant', () => {
  const PRESETS = '<option value="5m"></option><option value="1h" selected></option><option value="7d"></option><option value="30d"></option>';

  it('range-limit and min-seconds hide presets outside them; show-all-time adds All time from the limit', async () => {
    const { el, presets } = await mount('range-limit="7" min-seconds="600" show-all-time', PRESETS);
    expect(presets().map((p) => p.textContent!.trim())).toEqual(['Last hour', 'Last 7 days', expect.stringMatching(/^All time \(since .+\)$/)]);
    el.rangeLimit = undefined;
    await el.updateComplete;
    expect(presets().map((p) => p.textContent!.trim())).toContain('All time');
  });

  it('takes a typed relative range, and explains one it can’t use', async () => {
    const changes: string[] = [];
    const { el, root, open } = await mount('range-limit="30" error-message="Pick up to 30 days."', PRESETS);
    el.addEventListener('pf-change', (e) => changes.push((e as CustomEvent).detail.value));
    await open();
    const amount = root.querySelector<HTMLInputElement>('#amount')!;
    const unit = root.querySelector<HTMLSelectElement>('#unit')!;
    expect(amount.value).toBe('1');
    expect(unit.value).toBe('h');
    amount.value = '2';
    amount.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    unit.value = 'mo';
    unit.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
    await el.updateComplete;
    root.querySelector<HTMLButtonElement>('.relative .apply')!.click();
    await el.updateComplete;
    expect(root.querySelector('#relative-error')!.textContent).toBe('Pick up to 30 days.');
    expect(amount.getAttribute('aria-invalid')).toBe('true');
    unit.value = 'w';
    unit.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
    await el.updateComplete;
    root.querySelector<HTMLButtonElement>('.relative .apply')!.click();
    await el.updateComplete;
    expect(el.value).toBe('2w');
    expect(changes).toEqual(['2w']);
  });

  it('a custom range can end now', async () => {
    const { el, root, open } = await mount('range-limit="0"', PRESETS);
    await open();
    const from = root.querySelector<HTMLInputElement>('#from')!;
    from.value = '2026-12-01T08:00';
    from.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    const now = root.querySelector<HTMLInputElement>('#now')!;
    now.checked = true;
    now.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
    await el.updateComplete;
    expect(root.querySelector<HTMLInputElement>('#to')!.disabled).toBe(true);
    root.querySelector<HTMLButtonElement>('.custom .apply')!.click();
    await el.updateComplete;
    expect(el.value).toBe('2026-12-01T08:00/now');
    expect(root.querySelector('.trigger')!.textContent).toMatch(/– Now/);
  });

  it('date-only: date fields, and the end day is included', async () => {
    const { el, root, open } = await mount('date-only range-limit="0"', PRESETS);
    await open();
    const from = root.querySelector<HTMLInputElement>('#from')!;
    const to = root.querySelector<HTMLInputElement>('#to')!;
    expect(from.type).toBe('date');
    from.value = '2026-12-01';
    from.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    to.value = '2026-12-01';
    to.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    await el.updateComplete;
    root.querySelector<HTMLButtonElement>('.custom .apply')!.click();
    await el.updateComplete;
    expect(el.value).toBe('2026-12-01/2026-12-01');
    expect(el.range).toEqual({ start: new Date(2026, 11, 1), end: new Date(2026, 11, 2) });
  });

  it('variant="buttons": the presets in a row, and a button opening the custom range alone', async () => {
    const { el, root } = await mount('variant="buttons" range-limit="0"', PRESETS);
    const segments = [...root.querySelectorAll<HTMLButtonElement>('.segment')];
    expect(segments.map((b) => b.textContent!.trim())).toEqual(['Last 5 minutes', 'Last hour', 'Last 7 days', 'Last 30 days', '']);
    expect(segments[1].getAttribute('aria-pressed')).toBe('true');
    segments[2].click();
    await el.updateComplete;
    expect(el.value).toBe('7d');
    const custom = root.querySelector<HTMLButtonElement>('.segment.trigger')!;
    expect(custom.getAttribute('aria-label')).toBe('Custom range');
    root.querySelector<HTMLElement>('.panel')!.showPopover = vi.fn();
    custom.click();
    await el.updateComplete;
    expect(root.querySelector('.panel .presets')).toBeNull();
    expect(root.querySelector('.panel .custom')).not.toBeNull();
  });
});
