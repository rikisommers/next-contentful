import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

// The CSS-only components: each file is loaded by the app and has a section in the library's README.
const dir = join(__dirname, '../../elements/components');
const app = readFileSync(join(__dirname, '../../pages/_app.tsx'), 'utf8');
const readme = readFileSync(join(dir, 'README.md'), 'utf8');
const cssFiles = readdirSync(dir).filter((f) => f.startsWith('pf-') && f.endsWith('.css'));

describe('CSS components', () => {
  it.each(cssFiles)('%s is imported in _app', (file) => {
    expect(app).toContain(`elements/components/${file}`);
  });

  it.each(cssFiles)('%s opens with a comment saying what it is', (file) => {
    expect(readFileSync(join(dir, file), 'utf8').trimStart().startsWith('/*')).toBe(true);
  });

  const documented = ['pf-field', 'pf-badge', 'pf-accordion', 'pf-avatar', 'pf-card', 'pf-switch', 'pf-fieldset', 'pf-label'];
  it.each(documented)('%s has a README section', (name) => {
    expect(readme).toContain(name);
  });
});

/**
 * Components are tags: a stylesheet styles an element's own content, never a second way to build a
 * component from classes. These class versions remain while the site moves to their elements; the
 * list only shrinks.
 */
// pf-empty-state, pf-layout, pf-list-item and pf-src-dest became elements in the next PR (#155).
const CLASS_COMPONENTS_BEING_RETIRED = [
  'pf-accordion.css', 'pf-avatar.css', 'pf-badge.css', 'pf-card.css', 'pf-field.css',
  'pf-empty-state.css', 'pf-layout.css', 'pf-list-item.css', 'pf-src-dest.css',
];

describe('no new class-only components', () => {
  it('every CSS-only stylesheet is one being retired', () => {
    const cssOnly = cssFiles.filter((f) => /css only/i.test(readFileSync(join(dir, f), 'utf8').split('\n').slice(0, 12).join('\n')));
    expect(cssOnly.filter((f) => !CLASS_COMPONENTS_BEING_RETIRED.includes(f))).toEqual([]);
  });
});
