import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

// The library's stylesheets give each tag its look before its script loads; the site loads them all in _app.
const dir = join(__dirname, '../../packages/elements/src');
const app = readFileSync(join(__dirname, '../../pages/_app.tsx'), 'utf8');
const cssFiles = readdirSync(dir).filter((f) => f.startsWith('pf-') && f.endsWith('.css'));

describe('the library’s stylesheets in the site', () => {
  it.each(cssFiles)('%s is imported in _app', (file) => {
    expect(app).toContain(`pf-elements/${file}`);
  });
});
