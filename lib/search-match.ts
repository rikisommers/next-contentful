/**
 * Client-side search over the site index (/search.json): small enough to load on demand and match
 * in the browser, so no search service or library is needed. Shared by the ⌘K palette and tests.
 */

export type SearchKind = 'page' | 'article' | 'topic';

export interface SearchEntry {
  kind: SearchKind;
  title: string;
  url: string;
  /** Article summary, or a short description. */
  subtitle?: string;
  tags?: string[];
  /** Plain body text (articles), trimmed. */
  text?: string;
}

export interface SearchIndex {
  entries: SearchEntry[];
}

/** Lowercase, without accents, punctuation as spaces. */
export function normalize(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9+#.]+/g, ' ')
    .trim();
}

interface Prepared {
  entry: SearchEntry;
  title: string;
  tags: string;
  subtitle: string;
  text: string;
}

const prepared = new WeakMap<SearchEntry[], Prepared[]>();

function prepare(entries: SearchEntry[]): Prepared[] {
  let list = prepared.get(entries);
  if (!list) {
    list = entries.map((entry) => ({
      entry,
      title: ` ${normalize(entry.title)}`,
      tags: ` ${normalize((entry.tags ?? []).join(' '))}`,
      subtitle: ` ${normalize(entry.subtitle ?? '')}`,
      text: ` ${normalize(entry.text ?? '')}`,
    }));
    prepared.set(entries, list);
  }
  return list;
}

/** Points for one word in one field: whole word > start of a word > anywhere. */
export function fieldScore(field: string, word: string, weight: number): number {
  const at = field.indexOf(word);
  if (at < 0) return 0;
  const startsWord = field[at - 1] === ' ';
  const endsWord = at + word.length === field.length || field[at + word.length] === ' ';
  return weight * (startsWord ? (endsWord ? 3 : 2) : 1);
}

const KIND_ORDER: Record<SearchKind, number> = { page: 0, article: 1, topic: 2 };

/**
 * Entries matching every word of the query, best first. Titles count most, then topics, summary
 * and body text. An empty query returns pages, then articles, then topics, in index order.
 */
export function searchEntries(entries: SearchEntry[], query: string, limit = 20): SearchEntry[] {
  const words = normalize(query).split(' ').filter(Boolean);
  if (!words.length) {
    return [...entries].sort((a, b) => KIND_ORDER[a.kind] - KIND_ORDER[b.kind]).slice(0, limit);
  }
  const results: { entry: SearchEntry; score: number; index: number }[] = [];
  prepare(entries).forEach((p, index) => {
    let score = 0;
    for (const word of words) {
      const s =
        fieldScore(p.title, word, 10) + fieldScore(p.tags, word, 5) + fieldScore(p.subtitle, word, 3) + fieldScore(p.text, word, 1);
      if (!s) return; // every word must match somewhere
      score += s;
    }
    results.push({ entry: p.entry, score, index });
  });
  return results
    .sort((a, b) => b.score - a.score || KIND_ORDER[a.entry.kind] - KIND_ORDER[b.entry.kind] || a.index - b.index)
    .slice(0, limit)
    .map((r) => r.entry);
}
