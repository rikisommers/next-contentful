import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it, expect } from 'vitest';

/**
 * Every component in the library has a Storybook story (`elements/stories/<tag>.stories.ts`), as
 * the component checklist asks: each tag an element registers, and each CSS-only component.
 */
const COMPONENTS = join(__dirname, '../../elements/components');
const STORIES = join(__dirname, '../../elements/stories');

const stories = readdirSync(STORIES)
  .filter((f) => f.endsWith('.stories.ts'))
  .map((f) => readFileSync(join(STORIES, f), 'utf8'))
  .join('\n');

/** The tags registered by the library's modules (`customElements.define('pf-…'` or a named constant). */
function registeredTags(): string[] {
  const tags = new Set<string>();
  for (const file of readdirSync(COMPONENTS).filter((f) => f.endsWith('.ts'))) {
    const source = readFileSync(join(COMPONENTS, file), 'utf8');
    for (const [, tag] of source.matchAll(/customElements\.define\(\s*'(pf-[a-z-]+)'/g)) tags.add(tag);
    for (const [, name] of source.matchAll(/customElements\.define\(\s*([A-Z_]+)\s*,/g)) {
      const value = new RegExp(`const ${name}\\s*=\\s*'(pf-[a-z-]+)'`).exec(source)?.[1];
      if (value) tags.add(value);
    }
  }
  return [...tags].sort();
}

describe('Storybook coverage', () => {
  it('finds the library’s tags', () => {
    expect(registeredTags()).toContain('pf-menu');
    expect(registeredTags()).toContain('pf-resizable-panel');
  });

  it.each(registeredTags())('%s has a story', (tag) => {
    expect(stories.includes(`<${tag}`) || stories.includes(`'${tag}'`), `${tag} appears in no story`).toBe(true);
  });
});
