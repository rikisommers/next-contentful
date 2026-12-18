import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

// The library's stylesheets: each styles elements before their scripts load, and the app loads it.
const dir = join(__dirname, '../../elements/components');
const app = readFileSync(join(__dirname, '../../pages/_app.tsx'), 'utf8');
const cssFiles = readdirSync(dir).filter((f) => f.startsWith('pf-') && f.endsWith('.css'));

describe('CSS components', () => {
  it.each(cssFiles)('%s is imported in _app', (file) => {
    expect(app).toContain(`elements/components/${file}`);
  });

  it.each(cssFiles)('%s opens with a comment saying what it is', (file) => {
    expect(readFileSync(join(dir, file), 'utf8').trimStart().startsWith('/*')).toBe(true);
  });
});

/**
 * Components are tags: a stylesheet styles an element's own content (or the tag before its script
 * loads), never a second way to build a component from classes.
 */
// The last class versions, made elements in the next PR (#155); remove this when it lands.
const BECOMING_ELEMENTS = ['pf-empty-state.css', 'pf-layout.css', 'pf-list-item.css', 'pf-src-dest.css'];
const checked = cssFiles.filter((f) => !BECOMING_ELEMENTS.includes(f));

describe('no class-only components', () => {
  it.each(checked)('%s is not a CSS-only component', (file) => {
    const head = readFileSync(join(dir, file), 'utf8').split('\n').slice(0, 12).join('\n');
    expect(head).not.toMatch(/css only/i);
  });

  it.each(checked)('%s styles tags, not component classes', (file) => {
    const css = readFileSync(join(dir, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    // A component class is `.pf-<name>` starting a selector; tags, and parts an element renders itself (`.pf-x__part`), are fine.
    expect(css.match(/(^|[\s,>+~{}])\.pf-[a-z]+(-[a-z]+)*(?![\w-])/gm) ?? []).toEqual([]);
  });
});
