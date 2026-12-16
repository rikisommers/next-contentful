import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { FONTS, fontFilePath, type FontKey } from '../../utils/themes/fonts';
import { FONT_METRICS } from '../../utils/themes/font-metrics';
import { fallbackOverrides, fontMetrics, SYSTEM_FALLBACK_METRICS } from '../../scripts/lib/font-metrics.mjs';

const read = (file: string) => readFileSync(join(__dirname, '../../public/fonts', file));
const readFont = (key: string, file: string) => readFileSync(join(__dirname, '../..', fontFilePath(key as FontKey, file)));
const mainFile = (font: (typeof FONTS)[keyof typeof FONTS]) => {
  const faces: { files: string[]; style?: string }[] = font.faces;
  return (faces.find((f) => (f.style ?? 'normal') === 'normal') ?? faces[0]).files[0];
};

describe('font metrics', () => {
  it('reads the metrics of WOFF2 and WOFF files', () => {
    const oswald = fontMetrics(read('oswald/oswald-latin-wght-normal.woff2'));
    expect(oswald).toMatchObject({ unitsPerEm: 1000, ascent: 1193, descent: 289, lineGap: 0 });
    // Oswald is condensed: its letters are narrower than Arial's.
    expect(oswald.xWidthAvg / oswald.unitsPerEm).toBeLessThan(SYSTEM_FALLBACK_METRICS.sans.xWidthAvg / 2048);
    expect(fontMetrics(read('ITCGaramondStd-LtNarrow.woff')).unitsPerEm).toBe(2048);
    // A monospaced font: every letter and the space have one width.
    expect(fontMetrics(read('jetbrains-mono/JetBrainsMono-Regular.woff2')).xWidthAvg).toBeCloseTo(600, 6);
  });

  it.each(Object.entries(FONTS))('%s has up-to-date fallback overrides (yarn fonts:metrics)', (key, font) => {
    const expected = fallbackOverrides(fontMetrics(readFont(key, mainFile(font))), SYSTEM_FALLBACK_METRICS[font.category]);
    expect(FONT_METRICS[key]).toEqual(expected);
  });

  it('has no overrides for fonts that left the registry', () => {
    expect(Object.keys(FONT_METRICS).sort()).toEqual(Object.keys(FONTS).sort());
  });
});
