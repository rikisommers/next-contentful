import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it, expect } from 'vitest';

/**
 * Every component module in the library has browser tests beside it: `test/<module>.e2e.ts` with
 * its fixture page `test/<module>.e2e.html`, run by `yarn test:elements`. A module whose elements
 * are parts of another's family is tested with that family.
 */
const COMPONENTS = join(__dirname, '../../elements/components');
const TESTS = join(COMPONENTS, 'test');

/** Modules tested through another module's spec. */
const TESTED_WITH: Record<string, string> = {
  'pf-sidebar-menu': 'pf-sidebar',
  'pf-prompt-thread': 'pf-prompt-container',
  'pf-prompt-input': 'pf-prompt-container',
  'pf-prompt-message': 'pf-prompt-container',
};

/** The library's modules that register an element. */
const modules = readdirSync(COMPONENTS)
  .filter((f) => /^pf-.*\.ts$/.test(f))
  .filter((f) => /customElements\.define\(/.test(readFileSync(join(COMPONENTS, f), 'utf8')))
  .map((f) => f.replace(/\.ts$/, ''));

describe('browser test coverage', () => {
  it('finds the library’s modules', () => {
    expect(modules).toContain('pf-menu');
  });

  it.each(modules)('%s has a spec and a fixture page', (name) => {
    const spec = TESTED_WITH[name] ?? name;
    expect(existsSync(join(TESTS, `${spec}.e2e.ts`)), `test/${spec}.e2e.ts is missing`).toBe(true);
    expect(existsSync(join(TESTS, `${spec}.e2e.html`)), `test/${spec}.e2e.html is missing`).toBe(true);
  });

  it.each(readdirSync(TESTS).filter((f) => f.endsWith('.e2e.html')))('%s loads its element from source', (file) => {
    const html = readFileSync(join(TESTS, file), 'utf8');
    const name = file.replace(/\.e2e\.html$/, '');
    expect(html).toContain(`src="../${name}.ts"`);
  });
});
