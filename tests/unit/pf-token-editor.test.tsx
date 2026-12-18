import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import '../../elements/components/pf-token-editor';
import type { PfTokenEditor } from '../../elements/components/pf-token-editor';
import {
  contrastRatio,
  defaultValue,
  overridesCss,
  overridesJson,
  parseComputedColor,
  parseOverrides,
  toHex,
} from '../../elements/components/token-overrides';

beforeEach(() => localStorage.clear());
afterEach(() => {
  document.body.replaceChildren();
  document.getElementById('pf-token-overrides')?.remove();
  document.documentElement.removeAttribute('data-theme');
  document.documentElement.classList.remove('density-sm', 'density-md');
});

describe('token overrides', () => {
  const overrides = { light: { '--token-text-foreground': '#111111', '--token-surface-background': 'var(--token-color-base-slate-50)' }, dark: { '--token-text-foreground': '#eeeeee' } };

  it('writes CSS for each scheme', () => {
    expect(overridesCss(overrides)).toBe(
      ":root {\n  --token-text-foreground: #111111;\n  --token-surface-background: var(--token-color-base-slate-50);\n}\n[data-theme='dark'] {\n  --token-text-foreground: #eeeeee;\n}\n",
    );
    expect(overridesCss({ light: {}, dark: {} })).toBe('');
  });

  it('round-trips DTCG JSON, with references as aliases and unknown tokens skipped', () => {
    const json = overridesJson(overrides);
    const data = JSON.parse(json);
    expect(data.light['token-text-foreground']).toEqual({ $value: '#111111', $type: 'color' });
    expect(data.light['token-surface-background'].$value).toBe('{token-color-base-slate-50}');
    expect(parseOverrides(json).overrides).toEqual(overrides);
    const withUnknown = parseOverrides(JSON.stringify({ light: { 'token-nope': { $value: '1px' }, '--token-space-4': '5px' } }));
    expect(withUnknown).toEqual({ overrides: { light: { '--token-space-4': '5px' }, dark: {} }, unknown: ['--token-nope'] });
  });

  it('falls back to light for dark values that dark mode leaves alone', () => {
    expect(defaultValue('--token-space-4', 'dark')).toBe('4px');
    expect(defaultValue('--token-text-foreground', 'dark')).toBe('var(--token-color-base-white)');
  });

  it('reads computed colours and measures contrast', () => {
    expect(parseComputedColor('rgb(15, 23, 42)')).toEqual({ rgb: [15, 23, 42], alpha: 1 });
    expect(parseComputedColor('color(srgb 1 0.5 0 / 0.5)')).toEqual({ rgb: [255, 128, 0], alpha: 0.5 });
    expect(contrastRatio([0, 0, 0], [255, 255, 255])).toBeCloseTo(21, 0);
    expect(toHex([255, 128, 0])).toBe('#ff8000');
  });
});

describe('pf-token-editor', () => {
  const mount = async () => {
    document.body.innerHTML = '<pf-token-editor></pf-token-editor>';
    const el = document.querySelector('pf-token-editor') as PfTokenEditor;
    await el.updateComplete;
    return { el, root: el.shadowRoot! };
  };
  const field = (root: ShadowRoot, name: string) => root.querySelector<HTMLInputElement>(`input[aria-label="${name} value"]`)!;
  const style = () => document.getElementById('pf-token-overrides')!.textContent;

  it('lists the open groups and applies an edit live, saving it', async () => {
    const { el, root } = await mount();
    const changes: unknown[] = [];
    el.addEventListener('pf-change', (e) => changes.push((e as CustomEvent).detail.overrides));
    const input = field(root, '--token-text-foreground');
    expect(input.value).toBe('var(--token-color-base-slate-900)');
    input.value = '#123456';
    input.dispatchEvent(new Event('change'));
    await el.updateComplete;
    expect(style()).toContain('--token-text-foreground: #123456;');
    expect(changes.at(-1)).toEqual({ light: { '--token-text-foreground': '#123456' }, dark: {} });
    expect(JSON.parse(localStorage.getItem('pf-token-overrides')!).light['token-text-foreground'].$value).toBe('#123456');
    root.querySelector<HTMLButtonElement>('[aria-label="Reset --token-text-foreground"]')!.click();
    await el.updateComplete;
    expect(style()).toBe('');
    expect(localStorage.getItem('pf-token-overrides')).toBeNull();
  });

  it('edits dark values separately and switches the target to dark', async () => {
    const { el, root } = await mount();
    const dark = [...root.querySelectorAll<HTMLButtonElement>('[aria-label="Scheme"] button')].find((b) => b.textContent === 'Dark')!;
    dark.click();
    await el.updateComplete;
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(field(root, '--token-text-foreground').value).toBe('var(--token-color-base-white)');
    field(root, '--token-text-foreground').value = '#fafafa';
    field(root, '--token-text-foreground').dispatchEvent(new Event('change'));
    await el.updateComplete;
    expect(el.overrides).toEqual({ light: {}, dark: { '--token-text-foreground': '#fafafa' } });
    expect(style()).toContain("[data-theme='dark'] {\n  --token-text-foreground: #fafafa;");
  });

  it('sets the density on the target', async () => {
    const { el, root } = await mount();
    [...root.querySelectorAll<HTMLButtonElement>('[aria-label="Density"] button')].find((b) => b.textContent === 'SM')!.click();
    await el.updateComplete;
    expect(document.documentElement.classList.contains('density-sm')).toBe(true);
  });

  it('searches every group, shows only changed tokens, and imports JSON', async () => {
    const { el, root } = await mount();
    const search = root.querySelector<HTMLInputElement>('input[type="search"]')!;
    search.value = 'button-radius';
    search.dispatchEvent(new Event('input'));
    await el.updateComplete;
    expect([...root.querySelectorAll('.name')].map((n) => n.textContent)).toEqual(['--token-button-radius']);
    el.importJson(JSON.stringify({ light: { 'token-button-radius': { $value: '0' } } }));
    await el.updateComplete;
    expect(root.querySelector('[role="status"]')!.textContent).toBe('Imported 1 value');
    search.value = '';
    search.dispatchEvent(new Event('input'));
    const changed = root.querySelector<HTMLInputElement>('label.check input')!;
    changed.checked = true;
    changed.dispatchEvent(new Event('change'));
    await el.updateComplete;
    expect([...root.querySelectorAll('.name')].map((n) => n.textContent)).toEqual(['--token-button-radius']);
    el.importJson('not json');
    await el.updateComplete;
    expect(root.querySelector('[role="status"]')!.textContent).toBe('That file is not token JSON');
  });

  it('starts from saved overrides', async () => {
    localStorage.setItem('pf-token-overrides', overridesJson({ light: { '--token-space-4': '6px' }, dark: {} }));
    const { el } = await mount();
    expect(el.overrides.light).toEqual({ '--token-space-4': '6px' });
    expect(style()).toContain('--token-space-4: 6px;');
  });
});
