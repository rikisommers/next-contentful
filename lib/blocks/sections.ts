/**
 * Sections of a block list: the blocks a reader can jump to, each with an anchor id and a label.
 *
 * A header block (its eyebrow, or else its statement), an article block and a list block with a
 * title start a section. `PostBody` puts the ids on the blocks' `<section>`s and the section nav
 * links to them, so both read this one function.
 */
import type { BlockData } from './types';

export interface BlockSection {
  /** Anchor id, unique within the list. */
  id: string;
  /** Link text in the section nav. */
  label: string;
}

/** Longest label before it is cut with an ellipsis. */
const MAX_LABEL = 40;

/** A lower-case, hyphenated slug of `text` (letters and digits in any script). */
export function anchorSlug(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '');
}

function clip(text: string): string {
  const clean = text.replace(/__/g, '').replace(/\s+/g, ' ').trim();
  if (clean.length <= MAX_LABEL) return clean;
  const cut = clean.slice(0, MAX_LABEL);
  const space = cut.lastIndexOf(' ');
  return `${(space > MAX_LABEL / 2 ? cut.slice(0, space) : cut).trimEnd()}…`;
}

function labelOf(block: BlockData): string {
  switch (block.type) {
    case 'header':
      return block.title?.trim() || block.content?.trim() || '';
    case 'article':
    case 'list':
      return block.title?.trim() ?? '';
    default:
      return '';
  }
}

/**
 * One entry per block, in order: its section, or `null` for blocks that don't start one.
 * Ids are slugs of the labels, made unique with a number (`process`, `process-2`).
 */
export function blockSections(blocks: BlockData[]): (BlockSection | null)[] {
  const used = new Map<string, number>();
  return blocks.map((block) => {
    const label = labelOf(block);
    const base = label ? anchorSlug(label) || 'section' : '';
    if (!base) return null;
    const count = (used.get(base) ?? 0) + 1;
    used.set(base, count);
    return { id: count === 1 ? base : `${base}-${count}`, label: clip(label) };
  });
}

/** The sections of a block list, in order. */
export function sectionList(blocks: BlockData[]): BlockSection[] {
  return blockSections(blocks).filter((s): s is BlockSection => s !== null);
}
