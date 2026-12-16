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

  it('offers the common presets when the page writes none', async () => {
    const { presets, el } = await mount('', '');
    expect(presets().map((b) => b.textContent)).toEqual(['Last 15 minutes', 'Last hour', 'Last 24 hours', 'Last 7 days', 'Last 30 days', 'Today', 'Yesterday']);
    expect(el.value).toBe('15m');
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
    const { el, root, trigger, open } = await mount('max="2026-12-31T23:59"');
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
    root.querySelector<HTMLButtonElement>('.apply')!.click();
    await el.updateComplete;
    expect(root.querySelector('.error')!.textContent).toBe('The end must be after the start.');
    expect(to.getAttribute('aria-invalid')).toBe('true');
    expect(el.value).toBe('24h');
    await type(to, '2026-12-03T17:00');
    root.querySelector<HTMLButtonElement>('.apply')!.click();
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
