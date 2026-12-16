import { mkdtempSync, readFileSync, writeFileSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  isCatalogueId,
  previewUrl,
  registryCategory,
  registryKey,
  registryLicense,
  searchCatalogue,
  type CatalogueFont,
} from '../../utils/themes/font-catalogue';
import { addFont, plannedFaces, registryEntry } from '../../scripts/lib/fonts-add.mjs';

const ROOT = join(__dirname, '../..');
const font = (over: Partial<CatalogueFont>): CatalogueFont => ({
  id: 'x', family: 'X', category: 'sans-serif', license: 'OFL-1.1', subsets: ['latin'], weights: [400], styles: ['normal'], variable: false, ...over,
});

describe('catalogue names', () => {
  it('turns catalogue ids into registry keys', () => {
    expect(registryKey('space-grotesk')).toBe('spaceGrotesk');
    expect(registryKey('ibm-plex-mono')).toBe('ibmPlexMono');
    expect(registryKey('42dot-sans')).toBe('font42dotSans');
  });

  it('accepts only plain ids', () => {
    expect(isCatalogueId('space-grotesk')).toBe(true);
    for (const id of ['../etc', 'Space', 'a--b', '', 'a/b', 42]) expect(isCatalogueId(id)).toBe(false);
  });

  it('maps categories and licences', () => {
    expect(registryCategory('monospace')).toBe('mono');
    expect(registryCategory('slab-serif')).toBe('serif');
    expect(registryCategory('handwriting')).toBe('sans');
    expect(registryLicense('OFL-1.1')).toBe('ofl');
    expect(registryLicense('Apache-2.0')).toBe('open');
    expect(registryLicense('proprietary')).toBe('unknown');
  });
});

describe('catalogue search', () => {
  const fonts = [
    font({ id: 'inter', family: 'Inter' }),
    font({ id: 'material-icons', family: 'Material Icons', category: 'icons', license: 'Apache-2.0' }),
    font({ id: 'noto-sans-jp', family: 'Noto Sans JP', subsets: ['japanese'] }),
    font({ id: 'fraunces', family: 'Fraunces', category: 'serif' }),
  ];

  it('finds usable fonts by name and category', () => {
    expect(searchCatalogue(fonts, '').map((f) => f.id)).toEqual(['inter', 'fraunces']);
    expect(searchCatalogue(fonts, 'FRAUN').map((f) => f.id)).toEqual(['fraunces']);
    expect(searchCatalogue(fonts, '', 'serif').map((f) => f.id)).toEqual(['fraunces']);
    expect(searchCatalogue(fonts, '', '', 1)).toHaveLength(1);
  });

  it('ranks names starting with the query first', () => {
    const list = [
      font({ id: 'fusion-pixel-monospaced', family: 'Fusion Pixel Monospaced' }),
      font({ id: 'big-space', family: 'Big Space' }),
      font({ id: 'space-grotesk', family: 'Space Grotesk' }),
      font({ id: 'space', family: 'Space' }),
    ];
    expect(searchCatalogue(list, 'space').map((f) => f.id)).toEqual(['space', 'space-grotesk', 'big-space', 'fusion-pixel-monospaced']);
  });

  it('previews the regular upright face', () => {
    expect(previewUrl(font({ id: 'bebas', weights: [400] }))).toMatch(/\/bebas@latest\/latin-400-normal\.woff2$/);
    expect(previewUrl(font({ id: 'thin', weights: [100, 300], styles: ['italic'] }))).toMatch(/latin-300-italic\.woff2$/);
  });
});

describe('adding a font', () => {
  it('takes the weight axis of a variable font, else regular and bold', () => {
    const variable = plannedFaces({ id: 'a', weights: [300, 400, 700], styles: ['italic', 'normal'], variable: true });
    expect(variable.map((f: { file: string; weight: string; style: string }) => [f.file, f.weight, f.style])).toEqual([
      ['a/a-latin-wght-normal.woff2', '300 700', 'normal'],
      ['a/a-latin-wght-italic.woff2', '300 700', 'italic'],
    ]);
    const fixed = plannedFaces({ id: 'b', weights: [100, 400, 700, 900], styles: ['normal'], variable: false });
    expect(fixed.map((f: { weight: string }) => f.weight)).toEqual(['400', '700']);
    expect(plannedFaces({ id: 'c', weights: [300, 500], styles: ['normal'], variable: false })[0].weight).toBe('300');
  });

  it('writes a registry entry in the registry format', () => {
    expect(registryEntry('bebasNeue', { label: "Bebas 'Neue'", category: 'sans', license: 'ofl', faces: [{ file: 'b/b.woff2', weight: '400', style: 'normal' }] })).toBe(
      "  bebasNeue: { label: 'Bebas \\'Neue\\'', category: 'sans', license: 'ofl', faces: [{ files: ['b/b.woff2'], weight: '400' }] },\n"
    );
  });

  let root = '';
  afterEach(() => root && rmSync(root, { recursive: true, force: true }));

  it('downloads the files and licence, and registers the font with its fallback metrics', async () => {
    root = mkdtempSync(join(tmpdir(), 'fonts-add-'));
    mkdirSync(join(root, 'utils/themes'), { recursive: true });
    for (const f of ['fonts.ts', 'font-metrics.ts']) writeFileSync(join(root, 'utils/themes', f), readFileSync(join(ROOT, 'utils/themes', f)));
    const oswald = readFileSync(join(ROOT, 'public/fonts/oswald/oswald-latin-wght-normal.woff2'));
    const requested: string[] = [];
    const fetchImpl = async (input: RequestInfo | URL) => {
      const url = String(input);
      requested.push(url);
      if (url.endsWith('/fonts/test-sans')) {
        return new Response(JSON.stringify({ id: 'test-sans', family: 'Test Sans', category: 'sans-serif', license: 'OFL-1.1', subsets: ['latin'], weights: [200, 700], styles: ['normal'], variable: true }));
      }
      if (url.endsWith('.woff2')) return new Response(oswald);
      if (url.endsWith('/LICENSE')) return new Response('Open Font License');
      return new Response('', { status: 404 });
    };

    const result = await addFont('test-sans', { root, fetchImpl });
    expect(result).toMatchObject({ key: 'testSans', added: true, files: ['test-sans/test-sans-latin-wght-normal.woff2'] });
    expect(existsSync(join(root, 'public/fonts/test-sans/test-sans-latin-wght-normal.woff2'))).toBe(true);
    expect(readFileSync(join(root, 'public/fonts/test-sans/OFL.txt'), 'utf8')).toBe('Open Font License');
    const registry = readFileSync(join(root, 'utils/themes/fonts.ts'), 'utf8');
    expect(registry).toContain("  testSans: { label: 'Test Sans', category: 'sans', license: 'ofl', faces: [{ files: ['test-sans/test-sans-latin-wght-normal.woff2'], weight: '200 700' }] },\n} satisfies");
    // The same file as Oswald, so the same overrides.
    const metrics = readFileSync(join(root, 'utils/themes/font-metrics.ts'), 'utf8');
    const oswaldLine = metrics.match(/ {2}oswald: (\{.*\}),/)?.[1];
    expect(metrics).toContain(`  testSans: ${oswaldLine},\n};`);

    // A second time: already registered, nothing fetched.
    requested.length = 0;
    expect(await addFont('test-sans', { root, fetchImpl })).toEqual({ key: 'testSans', added: false });
    expect(requested).toEqual([]);
  });

  it('refuses fonts without an open licence', async () => {
    root = mkdtempSync(join(tmpdir(), 'fonts-add-'));
    mkdirSync(join(root, 'utils/themes'), { recursive: true });
    for (const f of ['fonts.ts', 'font-metrics.ts']) writeFileSync(join(root, 'utils/themes', f), readFileSync(join(ROOT, 'utils/themes', f)));
    const fetchImpl = async () =>
      new Response(JSON.stringify({ id: 'paid', family: 'Paid', category: 'serif', license: 'proprietary', subsets: ['latin'], weights: [400], styles: ['normal'], variable: false }));
    await expect(addFont('paid', { root, fetchImpl })).rejects.toThrow(/isn't an open licence/);
    await expect(addFont('../x', { root, fetchImpl })).rejects.toThrow(/Not a catalogue id/);
  });
});
