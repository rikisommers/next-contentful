import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { FONTS, fontFaceCss, fontOptions, fontPreloads, fontStack, isFontKey, SYSTEM_SANS, SYSTEM_SERIF } from '../../utils/themes/fonts';
import { themes } from '../../utils/themes/registry';
import { getThemeCssVars } from '../../utils/styleUtils';

const PUBLIC = join(__dirname, '../../public');

describe('font registry', () => {
  it.each(Object.entries(FONTS))('%s has its files in public/fonts', (_key, font) => {
    for (const face of font.faces) {
      expect(face.files.length).toBeGreaterThan(0);
      for (const file of face.files) expect(existsSync(join(PUBLIC, 'fonts', file)), file).toBe(true);
    }
  });

  it('open-licence fonts ship their licence file', () => {
    const registry: Record<string, { license: string; faces: { files: string[] }[] }> = FONTS;
    for (const font of Object.values(registry).filter((f) => f.license === 'ofl' || f.license === 'open')) {
      const dir = font.faces[0].files[0].split('/')[0];
      const file = font.license === 'ofl' ? 'OFL.txt' : 'LICENSE.txt';
      expect(existsSync(join(PUBLIC, 'fonts', dir, file)), `${dir}/${file}`).toBe(true);
    }
  });

  it('every bundled theme names a registry font or a CSS font stack', () => {
    for (const [name, theme] of Object.entries(themes)) {
      const data = (theme as { data: Record<string, unknown> }).data;
      for (const value of [data.fontFamilyPrimary, data.fontFamilySecondary]) {
        if (value === undefined) continue;
        expect(isFontKey(value) || String(value).includes(','), `${name}: ${String(value)}`).toBe(true);
      }
    }
  });

  it('offers every font in the editor once', () => {
    expect(fontOptions().map((o) => o.value).sort()).toEqual(Object.keys(FONTS).sort());
  });
});

describe('font values', () => {
  it('gives a registry font a fallback stack for its category', () => {
    expect(fontStack('oswald')).toBe(`'oswald', 'oswald fallback', ${SYSTEM_SANS}`);
    expect(fontStack('crimsonPro')).toBe(`'crimsonPro', 'crimsonPro fallback', ${SYSTEM_SERIF}`);
  });

  it('passes a CSS stack through, and falls back when empty', () => {
    expect(fontStack('Georgia, serif')).toBe('Georgia, serif');
    expect(fontStack(undefined, SYSTEM_SERIF)).toBe(SYSTEM_SERIF);
    expect(fontStack('  ')).toBe(SYSTEM_SANS);
  });

  it('writes the CSS variables with fallbacks', () => {
    const vars = getThemeCssVars({ name: 'x', data: { fontFamilyPrimary: 'oswald', fontFamilySecondary: 'crimsonPro' } });
    expect(vars['--font-family-primary']).toBe(`'oswald', 'oswald fallback', ${SYSTEM_SANS}`);
    expect(vars['--font-family-secondary']).toBe(`'crimsonPro', 'crimsonPro fallback', ${SYSTEM_SERIF}`);
  });
});

describe('font faces', () => {
  it('declares only the fonts asked for, once each', () => {
    const css = fontFaceCss(['crimsonPro', 'oswald', 'oswald', SYSTEM_SANS]);
    // Three faces, plus one fallback face per font.
    expect(css.match(/@font-face/g)).toHaveLength(5);
    expect(css).toContain("font-family:'oswald';src:url('/fonts/oswald/oswald-latin-wght-normal.woff2') format('woff2')");
    expect(css).toContain('font-style:italic');
    expect(css).not.toContain('aeonik');
    expect(fontFaceCss([SYSTEM_SANS, undefined])).toBe('');
  });

  it('declares a fallback face sized to the font', () => {
    const css = fontFaceCss(['oswald']);
    expect(css).toContain("@font-face{font-family:'oswald fallback';src:local('Arial'),local('ArialMT');size-adjust:");
    expect(css).toMatch(/ascent-override:[\d.]+%;descent-override:[\d.]+%;line-gap-override:[\d.]+%/);
    expect(fontFaceCss(['crimsonPro'])).toContain("src:local('Times New Roman')");
  });

  it('preloads the upright file of each font', () => {
    expect(fontPreloads(['crimsonPro', 'oswald', 'Georgia, serif'])).toEqual([
      '/fonts/crimson-pro/crimson-pro-latin-wght-normal.woff2',
      '/fonts/oswald/oswald-latin-wght-normal.woff2',
    ]);
  });
});
