/**
 * Reads the vertical metrics and average letter width of a font file (TTF, OTF, WOFF or WOFF2), for
 * metric-matched fallback faces (utils/themes/fonts.ts). No dependencies: WOFF tables are inflated
 * and WOFF2 decompressed with node:zlib, and only head, hhea, OS/2, cmap and hmtx are read.
 * @module scripts/lib/font-metrics
 */
import { brotliDecompressSync, inflateSync } from 'node:zlib';

/** English letter frequencies (and the space), for a width that matches running text. */
const WEIGHTS = {
  a: 0.0668, b: 0.0122, c: 0.0228, d: 0.0348, e: 0.1039, f: 0.0182, g: 0.0165, h: 0.0499, i: 0.057,
  j: 0.0013, k: 0.0063, l: 0.0329, m: 0.0197, n: 0.0552, o: 0.0614, p: 0.0158, q: 0.0008, r: 0.049,
  s: 0.0518, t: 0.0741, u: 0.0226, v: 0.008, w: 0.0193, x: 0.0012, y: 0.0162, z: 0.0006, ' ': 0.1818,
};

/** WOFF2's known-table list: a directory entry's flags index into it. */
const WOFF2_TAGS = [
  'cmap', 'head', 'hhea', 'hmtx', 'maxp', 'name', 'OS/2', 'post', 'cvt ', 'fpgm', 'glyf', 'loca', 'prep',
  'CFF ', 'VORG', 'EBDT', 'EBLC', 'gasp', 'hdmx', 'kern', 'LTSH', 'PCLT', 'VDMX', 'vhea', 'vmtx', 'BASE',
  'GDEF', 'GPOS', 'GSUB', 'EBSC', 'JSTF', 'MATH', 'CBDT', 'CBLC', 'COLR', 'CPAL', 'SVG ', 'sbix', 'acnt',
  'avar', 'bdat', 'bloc', 'bsln', 'cvar', 'fdsc', 'feat', 'fmtx', 'fvar', 'gvar', 'hsty', 'just', 'lcar',
  'mort', 'morx', 'opbd', 'prop', 'trak', 'Zapf', 'Silf', 'Glat', 'Gloc', 'Feat', 'Sill',
];

const tagAt = (buf, at) => buf.toString('latin1', at, at + 4);

/** Tables of a plain TrueType / OpenType file. */
function sfntTables(buf) {
  const tables = new Map();
  const count = buf.readUInt16BE(4);
  for (let i = 0; i < count; i++) {
    const at = 12 + i * 16;
    const offset = buf.readUInt32BE(at + 8);
    tables.set(tagAt(buf, at), buf.subarray(offset, offset + buf.readUInt32BE(at + 12)));
  }
  return tables;
}

function woffTables(buf) {
  const tables = new Map();
  const count = buf.readUInt16BE(12);
  for (let i = 0; i < count; i++) {
    const at = 44 + i * 20;
    const offset = buf.readUInt32BE(at + 4);
    const data = buf.subarray(offset, offset + buf.readUInt32BE(at + 8));
    tables.set(tagAt(buf, at), buf.readUInt32BE(at + 8) < buf.readUInt32BE(at + 12) ? inflateSync(data) : data);
  }
  return tables;
}

function woff2Tables(buf) {
  let at = 48;
  const base128 = () => {
    let value = 0;
    for (let i = 0; i < 5; i++) {
      const byte = buf[at++];
      value = value * 128 + (byte & 0x7f);
      if (!(byte & 0x80)) return value;
    }
    throw new Error('Bad UIntBase128');
  };
  const entries = [];
  for (let i = 0, count = buf.readUInt16BE(12); i < count; i++) {
    const flags = buf[at++];
    let tag = WOFF2_TAGS[flags & 0x3f];
    if ((flags & 0x3f) === 0x3f) {
      tag = tagAt(buf, at);
      at += 4;
    }
    const version = flags >> 6;
    const length = base128();
    // glyf and loca are transformed unless version 3; any other table only when its version isn't 0.
    const transformed = tag === 'glyf' || tag === 'loca' ? version !== 3 : version !== 0;
    entries.push({ tag, transformed, length: transformed ? base128() : length });
  }
  const data = brotliDecompressSync(buf.subarray(at, at + buf.readUInt32BE(20)));
  const tables = new Map();
  let offset = 0;
  for (const entry of entries) {
    // A transformed table has another layout; hmtx is the only one read here, and it is optional.
    if (!entry.transformed) tables.set(entry.tag, data.subarray(offset, offset + entry.length));
    offset += entry.length;
  }
  return tables;
}

/** The glyph for each character, from a format 4 or format 12 cmap subtable. */
function glyphLookup(cmap) {
  const subtables = [];
  for (let i = 0, count = cmap.readUInt16BE(2); i < count; i++) {
    const platform = cmap.readUInt16BE(4 + i * 8);
    const offset = cmap.readUInt32BE(8 + i * 8);
    const format = cmap.readUInt16BE(offset);
    if ((platform === 0 || platform === 3) && (format === 4 || format === 12)) subtables.push({ format, offset });
  }
  const table = subtables.find((s) => s.format === 12) ?? subtables[0];
  if (!table) return () => 0;
  const { format, offset } = table;
  if (format === 12) {
    const groups = cmap.readUInt32BE(offset + 12);
    return (code) => {
      for (let g = 0; g < groups; g++) {
        const at = offset + 16 + g * 12;
        const start = cmap.readUInt32BE(at);
        if (code >= start && code <= cmap.readUInt32BE(at + 4)) return cmap.readUInt32BE(at + 8) + code - start;
      }
      return 0;
    };
  }
  const segs = cmap.readUInt16BE(offset + 6) / 2;
  const ends = offset + 14;
  const starts = ends + segs * 2 + 2;
  const deltas = starts + segs * 2;
  const rangeOffsets = deltas + segs * 2;
  return (code) => {
    for (let s = 0; s < segs; s++) {
      if (code > cmap.readUInt16BE(ends + s * 2)) continue;
      if (code < cmap.readUInt16BE(starts + s * 2)) return 0;
      const delta = cmap.readInt16BE(deltas + s * 2);
      const rangeAt = rangeOffsets + s * 2;
      const range = cmap.readUInt16BE(rangeAt);
      if (range === 0) return (code + delta) & 0xffff;
      const glyph = cmap.readUInt16BE(rangeAt + range + (code - cmap.readUInt16BE(starts + s * 2)) * 2);
      return glyph === 0 ? 0 : (glyph + delta) & 0xffff;
    }
    return 0;
  };
}

/**
 * A font's metrics in font units: `ascent`, `descent` (positive), `lineGap`, `unitsPerEm` and
 * `xWidthAvg`, the letter-frequency weighted average width (the OS/2 average when hmtx can't be read).
 */
export function fontMetrics(buf) {
  const signature = tagAt(buf, 0);
  const tables = signature === 'wOF2' ? woff2Tables(buf) : signature === 'wOFF' ? woffTables(buf) : sfntTables(buf);
  const head = tables.get('head');
  const hhea = tables.get('hhea');
  const os2 = tables.get('OS/2');
  if (!head || !hhea) throw new Error('Missing head or hhea table');

  const unitsPerEm = head.readUInt16BE(18);
  // Browsers use the typo metrics when the font asks for them (fsSelection bit 7), else hhea.
  const useTypo = os2 && os2.length >= 74 && (os2.readUInt16BE(62) & 0x80) !== 0;
  const ascent = useTypo ? os2.readInt16BE(68) : hhea.readInt16BE(4);
  const descent = Math.abs(useTypo ? os2.readInt16BE(70) : hhea.readInt16BE(6));
  const lineGap = useTypo ? os2.readInt16BE(72) : hhea.readInt16BE(8);

  let xWidthAvg = os2 ? os2.readInt16BE(2) : unitsPerEm / 2;
  const hmtx = tables.get('hmtx');
  const cmap = tables.get('cmap');
  if (hmtx && cmap) {
    const longMetrics = hhea.readUInt16BE(34);
    const advance = (glyph) => hmtx.readUInt16BE(Math.min(glyph, longMetrics - 1) * 4);
    const glyphOf = glyphLookup(cmap);
    let total = 0;
    let weight = 0;
    for (const [char, w] of Object.entries(WEIGHTS)) {
      const glyph = glyphOf(char.charCodeAt(0));
      if (glyph === 0) continue;
      total += advance(glyph) * w;
      weight += w;
    }
    if (weight > 0) xWidthAvg = total / weight;
  }
  return { ascent, descent, lineGap, unitsPerEm, xWidthAvg };
}

/**
 * The overrides that make `fallback` take the space `font` will: size-adjust from the average widths,
 * and the vertical metrics divided by it. Percentages, rounded to 2 decimals.
 */
export function fallbackOverrides(font, fallback) {
  const sizeAdjust = font.xWidthAvg / font.unitsPerEm / (fallback.xWidthAvg / fallback.unitsPerEm);
  const pct = (value) => Math.round((value / (font.unitsPerEm * sizeAdjust)) * 10000) / 100;
  return {
    sizeAdjust: Math.round(sizeAdjust * 10000) / 100,
    ascent: pct(font.ascent),
    descent: pct(font.descent),
    lineGap: pct(font.lineGap),
  };
}

/**
 * The local fonts a fallback face is drawn from, per registry category, with their metrics (Arial,
 * Times New Roman and Courier New: on macOS and Windows; other systems use the stack after them).
 */
export const SYSTEM_FALLBACK_METRICS = {
  sans: { ascent: 1854, descent: 434, lineGap: 67, unitsPerEm: 2048, xWidthAvg: 903.45 },
  serif: { ascent: 1825, descent: 443, lineGap: 87, unitsPerEm: 2048, xWidthAvg: 818.66 },
  mono: { ascent: 1705, descent: 615, lineGap: 0, unitsPerEm: 2048, xWidthAvg: 1229 },
};
