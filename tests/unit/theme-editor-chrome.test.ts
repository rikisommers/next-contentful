import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { EDITOR_CHROME_VARS, editorChromeCss } from '../../utils/theme-editor/editor-chrome';

describe('theme editor chrome', () => {
  it('scopes the fixed variables to the editor sidebar panel', () => {
    const css = editorChromeCss('#theme-editor');
    expect(css.startsWith('#theme-editor::part(panel){')).toBe(true);
    for (const [name, value] of Object.entries(EDITOR_CHROME_VARS)) expect(css).toContain(`${name}:${value};`);
    expect(css).toContain('color-scheme:dark');
  });

  it('scopes them to an element itself with no part: the theme editor tab of the app sidebar', () => {
    const css = editorChromeCss('#app-sidebar pf-tab-panel[value="theme"]', { part: null });
    expect(css.startsWith('#app-sidebar pf-tab-panel[value="theme"]{')).toBe(true);
  });

  it('redeclares every variable styles/variables.scss derives from theme variables', () => {
    // A variable declared on :root as var(--other) resolves there, so overriding --other in the
    // editor doesn't reach it: the editor must declare it too.
    const scss = readFileSync('styles/variables.scss', 'utf8');
    const derived = [...scss.matchAll(/^\s*(--[\w-]+):\s*var\(--[\w-]+\)/gm)].map((m) => m[1]);
    expect(derived.length).toBeGreaterThan(0);
    const missing = derived.filter((name) => name !== '--accent-color' && !(name in EDITOR_CHROME_VARS));
    expect(missing).toEqual([]);
  });
});
