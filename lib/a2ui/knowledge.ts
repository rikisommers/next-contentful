/**
 * What the chat agent knows, sized for speed: a short index of the owner and every listed case
 * study, each with its opening lines (in the cached system prompt, so the model can choose from
 * the whole set), and longer excerpts of only the case studies that clearly match a question (in
 * its user turn), picked on the server with the site search's scoring. One model
 * call, no tool round trip, and a few thousand input tokens instead of the whole site.
 * @module lib/a2ui/knowledge
 */
import { toMarkdown } from '../article-content';
import { docText } from '../search-index';
import { fieldScore, normalize } from '../search-match';
import { listedArticles, type ArticleDocs, type FeedArticle } from '../seo-feeds';
import type { Profile } from '../profile';
import { toPlainText } from '../../components/utils/plain-text';

/** One case study or post, ready to rank and quote. */
export interface KnowledgeItem {
  slug: string;
  title: string;
  subtitle: string;
  client: string;
  skills: string[];
  /** ISO date, for "recent" questions. */
  published: string;
  /** The body as Markdown (images and links kept). */
  markdown: string;
  /** Plain text, for ranking. */
  text: string;
}

export interface Knowledge {
  /** The owner and one line per case study: the cached part of the prompt. */
  index: string;
  items: KnowledgeItem[];
}

/** How many case studies a question's excerpts cover, and how long each may be. */
export const RETRIEVE_COUNT = 4;
export const EXCERPT_CHARS = 1500;
/** A match counts only above this score (a word in a title, skill or summary, or several in the body), and within reach of the best. */
const MIN_SCORE = 6;
const NEAR_BEST = 0.35;
const MAX_IMAGES = 3;
/** The summary each case study gets in the index: its opening text, cut here. */
export const SUMMARY_CHARS = 280;

const clip = (text: string, max: number) => (text.length <= max ? text : `${text.slice(0, max).replace(/\s+\S*$/, '')}…`);
const plain = (text?: string | null) => toPlainText(text ?? '').replace(/\s+/g, ' ').trim().replace(/\.$/, '');

/** The owner and every listed case study, one line each, from published content only. */
export function buildKnowledge(profile: Profile, articles: FeedArticle[], docs: ArticleDocs, space?: string): Knowledge {
  const items: KnowledgeItem[] = listedArticles(articles, space)
    .filter((a) => docs[a.slug]?.length)
    .map((a) => ({
      slug: a.slug,
      title: plain(a.title) || a.slug,
      subtitle: plain(a.subtitle),
      client: plain(a.client),
      skills: (a.skills ?? []).map((s) => s.trim()).filter(Boolean),
      published: (a.firstPublishedAt || a.publishedAt || '').slice(0, 10),
      markdown: toMarkdown(docs[a.slug]),
      text: docText(docs[a.slug]),
    }));

  const owner = [
    `Owner: ${[profile.name, profile.jobTitle, profile.location].filter(Boolean).join(', ')}`,
    profile.summary || profile.headline || '',
    profile.skills.length ? `Skills: ${profile.skills.join(', ')}` : '',
    profile.openToWork ? `Open to work${profile.availability ? ` (${profile.availability})` : ''}` : '',
  ].filter(Boolean);
  const lines = [...items]
    .sort((a, b) => b.published.localeCompare(a.published))
    .map((i) => {
      const details = [i.subtitle, i.client && `Client: ${i.client}`, i.skills.length && `Skills: ${i.skills.join(', ')}`, i.published].filter(Boolean);
      const summary = clip(i.text, SUMMARY_CHARS);
      return `- ${i.slug}: ${i.title}${details.length ? ` — ${details.join('. ')}` : ''}${summary ? `\n  ${summary}` : ''}`;
    });
  return { index: [...owner, '', 'Case studies (slug: title — details, then the opening of each), newest first:', ...lines].join('\n'), items };
}

const STOP = new Set(
  'a an and any are as at be been by can could did do does for from has have how i in is it its me my of on or show that the their them there this to us was we were what when where which who why will with you your about tell work project projects done built build used use using made main owner new like today'.split(' ')
);
const RECENT = /\b(recent|recently|latest|newest|last|current|now)\b/i;

/**
 * The case studies that best match a question, best first: every meaningful word scored on title,
 * skills, summary and body (the site search's weights). Weak matches are left out: the index
 * already names every case study, so a question nothing matches gets no excerpts (and the "none"
 * shape, or cards from the index). "Recent" questions get the newest.
 */
export function retrieve(question: string, items: KnowledgeItem[], count = RETRIEVE_COUNT): KnowledgeItem[] {
  const words = normalize(question)
    .split(' ')
    .filter((w) => w.length > 1 && !STOP.has(w));
  const byDate = [...items].sort((a, b) => b.published.localeCompare(a.published));
  const recent = RECENT.test(question);
  const scored = items.map((item) => {
    const fields = [` ${normalize(item.title)}`, ` ${normalize(item.skills.join(' '))}`, ` ${normalize(`${item.subtitle} ${item.client}`)}`, ` ${normalize(item.text)}`];
    let score = 0;
    for (const w of words) score += fieldScore(fields[0], w, 10) + fieldScore(fields[1], w, 5) + fieldScore(fields[2], w, 3) + Math.min(fieldScore(fields[3], w, 1), 3);
    return { item, score };
  });
  const best = Math.max(0, ...scored.map((s) => s.score));
  const matched = scored.filter((s) => s.score >= MIN_SCORE && s.score >= best * NEAR_BEST);
  if (recent) {
    // Recent questions: the newest, matching ones first.
    const order = (i: KnowledgeItem) => (matched.some((m) => m.item === i) ? 0 : 1);
    return [...byDate].sort((a, b) => order(a) - order(b) || b.published.localeCompare(a.published)).slice(0, Math.min(count, 2));
  }
  return matched
    .sort((a, b) => b.score - a.score)
    .slice(0, count)
    .map((s) => s.item);
}

/** A case study's text cut to `max` characters, keeping its first images (the model may only use those). */
export function excerpt(item: KnowledgeItem, max = EXCERPT_CHARS): string {
  const images = item.markdown.match(/!\[[^\]]*\]\([^)\s]+\)/g)?.slice(0, MAX_IMAGES) ?? [];
  const body = item.markdown
    .replace(/!\[[^\]]*\]\([^)\s]+\)/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  const cut = clip(body, max);
  return [`## ${item.slug}: ${item.title}`, cut, ...(images.length ? ['Images:', ...images] : [])].join('\n\n');
}

/** The user turn: the matching excerpts, then the question last. */
export function questionTurn(question: string, picked: KnowledgeItem[]): string {
  const excerpts = picked.length ? picked.map((i) => excerpt(i)).join('\n\n---\n\n') : '(none)';
  return `Excerpts from the case studies that best match the question (the only source for facts, images, links and quotes):\n\n${excerpts}\n\n---\n\nQuestion: ${question}`;
}
