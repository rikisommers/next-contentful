import { afterEach, describe, expect, it } from 'vitest';
import '../../elements/components/pf-input-color';
import { contrastRatio, normalizeHex, type PfInputColor } from '../../elements/components/pf-input-color';

afterEach(() => document.body.replaceChildren());

const make = async (html: string) => {
  document.body.innerHTML = html;
  const el = document.querySelector<PfInputColor>('pf-input-color')!;
  await el.updateComplete;
  return el;
};
const type = async (el: PfInputColor, text: string) => {
  const input = el.shadowRoot!.querySelector<HTMLInputElement>('#control')!;
  input.value = text;
  input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  await el.updateComplete;
};

describe('colour maths', () => {
  it('normalises hex codes and measures WCAG contrast', () => {
    expect(normalizeHex('#ABC')).toBe('#aabbcc');
    expect(normalizeHex(' #112233 ')).toBe('#112233');
    expect(normalizeHex('red')).toBeNull();
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrastRatio('#777777', '#777777')).toBeCloseTo(1, 5);
    expect(contrastRatio('#000', 'nope')).toBeNull();
  });
});

describe('pf-input-color', () => {
  it('shows the value in the swatch and as text, and a named swatch', async () => {
    const el = await make('<pf-input-color label="Accent" value="#112233"></pf-input-color>');
    const root = el.shadowRoot!;
    expect(root.querySelector<HTMLInputElement>('#control')!.value).toBe('#112233');
    const swatch = root.querySelector<HTMLInputElement>('input[type="color"]')!;
    expect(swatch.value).toBe('#112233');
    expect(swatch.getAttribute('aria-label')).toBe('Pick a colour');
    expect(root.querySelector('label')!.textContent).toContain('Accent');
  });

  it('fires pf-change from the swatch and once typed text is a colour', async () => {
    const el = await make('<pf-input-color label="Accent" value="#112233"></pf-input-color>');
    const changes: string[] = [];
    el.addEventListener('pf-change', (e) => changes.push((e as CustomEvent<{ value: string }>).detail.value));
    const swatch = el.shadowRoot!.querySelector<HTMLInputElement>('input[type="color"]')!;
    swatch.value = '#445566';
    swatch.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    await type(el, '#ab');
    await type(el, 'ABCDEF');
    expect(changes).toEqual(['#445566', '#abcdef']);
    expect(el.value).toBe('#abcdef');
  });

  it('grades contrast against another colour', async () => {
    const el = await make('<pf-input-color label="Text" value="#000000" contrast-against="#ffffff" contrast-label="text on background"></pf-input-color>');
    const badge = () => el.shadowRoot!.querySelector<HTMLElement>('.contrast')!;
    expect(badge().dataset.level).toBe('aa');
    expect(badge().textContent).toContain('21.0:1');
    expect(badge().title).toContain('text on background');
    el.value = '#949494';
    await el.updateComplete;
    expect(badge().dataset.level).toBe('large');
    el.value = '#eeeeee';
    await el.updateComplete;
    expect(badge().dataset.level).toBe('fail');
  });
});
