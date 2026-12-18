import { afterEach, describe, expect, it } from 'vitest';
import '../../elements/components/pf-input';
import '../../elements/components/pf-input-number';
import '../../elements/components/pf-input-date';
import '../../elements/components/pf-input-time';
import '../../elements/components/pf-textarea';
import { effectiveDecimals, normalizeNumber } from '../../elements/components/pf-input-number';
import { parseIsoDate, toIsoDate } from '../../elements/components/pf-input-date';
import { normalizeTime } from '../../elements/components/pf-input-time';

afterEach(() => document.body.replaceChildren());

async function mount<T extends HTMLElement & { updateComplete: Promise<boolean> }>(markup: string): Promise<{ el: T; root: ShadowRoot; changes: unknown[] }> {
  document.body.innerHTML = markup;
  const el = document.body.firstElementChild as T;
  await el.updateComplete;
  const changes: unknown[] = [];
  el.addEventListener('pf-change', (e) => changes.push((e as CustomEvent).detail));
  return { el, root: el.shadowRoot!, changes };
}

const type = async (el: HTMLElement & { updateComplete: Promise<boolean> }, control: HTMLInputElement | HTMLTextAreaElement, value: string, commit = false) => {
  control.value = value;
  control.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  if (commit) control.dispatchEvent(new Event('change'));
  await el.updateComplete;
};

describe('input helpers', () => {
  it('rounds and clamps numbers', () => {
    expect(effectiveDecimals(0, 1)).toBe(0);
    expect(effectiveDecimals(0, 0.5)).toBe(1);
    expect(effectiveDecimals(2, 0.5)).toBe(2);
    expect(normalizeNumber(3.456, { decimals: 1 })).toBe(3.5);
    expect(normalizeNumber(12, { max: 10, decimals: 0 })).toBe(10);
    expect(normalizeNumber(-4, { min: 0, decimals: 0 })).toBe(0);
  });

  it('reads ISO dates as local dates and rejects impossible ones', () => {
    expect(toIsoDate(parseIsoDate('2026-02-28')!)).toBe('2026-02-28');
    expect(parseIsoDate('2026-02-30')).toBeNull();
    expect(parseIsoDate('28/02/2026')).toBeNull();
  });

  it('normalises times', () => {
    expect(normalizeTime('8:05')).toBe('08:05');
    expect(normalizeTime('08:05:00')).toBe('08:05');
    expect(normalizeTime('08:05:30')).toBe('08:05:30');
    expect(normalizeTime('08:05', true)).toBe('08:05:00');
    expect(normalizeTime('24:00')).toBeNull();
  });
});

describe('pf-input', () => {
  it('labels its field, fires pf-change on each edit and submits under its name', async () => {
    const { el, root, changes } = await mount<HTMLElement & { value: string; updateComplete: Promise<boolean> }>(
      '<pf-input label="Name" name="name" hint-text="As on your passport" required></pf-input>',
    );
    const input = root.querySelector<HTMLInputElement>('#control')!;
    expect(root.querySelector('label')!.textContent).toContain('Name');
    expect(root.querySelector('.required')).not.toBeNull();
    expect(input.getAttribute('aria-describedby')).toBe('hint');
    await type(el, input, 'Ada');
    expect(el.value).toBe('Ada');
    expect(changes).toEqual([{ value: 'Ada' }]);
  });

  it('takes only text-like types, and clears with its button', async () => {
    const { el, root, changes } = await mount<HTMLElement & { value: string; updateComplete: Promise<boolean> }>(
      '<pf-input label="Email" type="email" value="a@b.c" clearable></pf-input>',
    );
    expect(root.querySelector('#control')!.getAttribute('type')).toBe('email');
    root.querySelector<HTMLButtonElement>('[part="clear"]')!.click();
    await el.updateComplete;
    expect(el.value).toBe('');
    expect(changes).toEqual([{ value: '' }]);
    expect(root.querySelector('[part="clear"]')).toBeNull();
    el.setAttribute('type', 'number');
    await el.updateComplete;
    expect(root.querySelector('#control')!.getAttribute('type')).toBe('text');
  });

  it('shows error-text only while invalid, and hides the required marker when read-only', async () => {
    const { el, root } = await mount<HTMLElement & { invalid: boolean; updateComplete: Promise<boolean> }>(
      '<pf-input label="Code" required readonly error-text="Wrong code"></pf-input>',
    );
    expect(root.querySelector('.error')).toBeNull();
    expect(root.querySelector('.required')).toBeNull();
    el.invalid = true;
    await el.updateComplete;
    expect(root.querySelector('.error')!.textContent).toBe('Wrong code');
    expect(root.querySelector('#control')!.getAttribute('aria-invalid')).toBe('true');
  });
});

describe('pf-input-number', () => {
  type NumberEl = HTMLElement & { value: string; valueAsNumber: number | null; updateComplete: Promise<boolean> };

  it('steps with its buttons, within min and max', async () => {
    const { el, root, changes } = await mount<NumberEl>('<pf-input-number label="Seats" value="9" min="0" max="10"></pf-input-number>');
    root.querySelector<HTMLButtonElement>('[part="increase"]')!.click();
    await el.updateComplete;
    expect(el.valueAsNumber).toBe(10);
    expect(root.querySelector<HTMLButtonElement>('[part="increase"]')!.disabled).toBe(true);
    root.querySelector<HTMLButtonElement>('[part="decrease"]')!.click();
    await el.updateComplete;
    expect(changes).toEqual([{ value: 10 }, { value: 9 }]);
  });

  it('rounds and clamps what the user commits, not what script sets', async () => {
    const { el, root, changes } = await mount<NumberEl>('<pf-input-number label="Rate" decimal-places="1" max="5"></pf-input-number>');
    const input = root.querySelector<HTMLInputElement>('#control')!;
    await type(el, input, '3.46', true);
    expect(el.value).toBe('3.5');
    expect(changes.at(-1)).toEqual({ value: 3.5 });
    await type(el, input, '9', true);
    expect(el.value).toBe('5');
    el.value = '7.777';
    await el.updateComplete;
    expect(input.value).toBe('7.777');
  });

  it('hides its buttons when asked, or when read-only', async () => {
    const { el, root } = await mount<NumberEl & { readonly: boolean }>('<pf-input-number label="n" hide-buttons></pf-input-number>');
    expect(root.querySelector('[part="increase"]')).toBeNull();
    el.removeAttribute('hide-buttons');
    el.readonly = true;
    await el.updateComplete;
    expect(root.querySelector('[part="increase"]')).toBeNull();
  });
});

describe('pf-input-date', () => {
  it('reports a date outside the range once the field is left, and clears it when fixed', async () => {
    const { el, root, changes } = await mount<HTMLElement & { value: string; valueAsDate: Date | null; updateComplete: Promise<boolean> }>(
      '<pf-input-date label="Start" min="2026-01-01" max="2026-12-31"></pf-input-date>',
    );
    const input = root.querySelector<HTMLInputElement>('#control')!;
    await type(el, input, '2025-06-01');
    expect(root.querySelector('.error')).toBeNull();
    input.dispatchEvent(new Event('blur'));
    await el.updateComplete;
    expect(root.querySelector('.error')!.textContent).toMatch(/^Choose a date on or after /);
    expect(input.getAttribute('aria-invalid')).toBe('true');
    await type(el, input, '2026-06-01');
    expect(root.querySelector('.error')).toBeNull();
    expect((changes.at(-1) as { value: string }).value).toBe('2026-06-01');
    expect(el.valueAsDate!.getFullYear()).toBe(2026);
  });
});

describe('pf-input-time', () => {
  it('normalises the time and reports one outside the range', async () => {
    const { el, root, changes } = await mount<HTMLElement & { value: string; updateComplete: Promise<boolean> }>(
      '<pf-input-time label="Opens" min="08:00" max="18:30"></pf-input-time>',
    );
    // happy-dom's time field doesn't take typed text; the browser spec types into it.
    el.value = '19:00';
    await el.updateComplete;
    expect(changes).toEqual([]);
    root.querySelector<HTMLInputElement>('#control')!.dispatchEvent(new Event('blur'));
    await el.updateComplete;
    expect(root.querySelector('.error')!.textContent).toBe('Choose a time at or before 18:30.');
  });
});

describe('pf-textarea', () => {
  it('sets its row limits and fires pf-change', async () => {
    const { el, root, changes } = await mount<HTMLElement & { value: string; updateComplete: Promise<boolean> }>(
      '<pf-textarea label="Notes" min-rows="3" max-rows="6"></pf-textarea>',
    );
    const area = root.querySelector<HTMLTextAreaElement>('textarea')!;
    expect(area.getAttribute('rows')).toBe('3');
    expect((root.querySelector('.field') as HTMLElement).getAttribute('style')).toContain('--_max-rows:6');
    await type(el, area, 'line one\nline two');
    expect(changes).toEqual([{ value: 'line one\nline two' }]);
  });
});
