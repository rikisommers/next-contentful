import Anthropic from '@anthropic-ai/sdk';
import type { NextApiRequest, NextApiResponse } from 'next';
import { getArticleDocs, getFooter, getLoading, getSitemapEntries } from '../../../lib/contentful/api';
import { buildLlmsFullTxt, listedArticles } from '../../../lib/seo-feeds';
import { buildProfile } from '../../../lib/profile';
import { catalogId } from '../../../lib/a2ui/catalog';
import { AgentIncomplete, AgentRefusal, MAX_QUESTION_LENGTH, answerToMessages, askAgent } from '../../../lib/a2ui/agent';
import { createLimiter, limitsFromEnv } from '../../../lib/a2ui/limits';

const CORPUS_TTL_MS = 60 * 60_000;
let corpus: { text: string; at: number } | null = null;
let client: Anthropic | null = null;
const check = createLimiter(limitsFromEnv());

/** Published content as Markdown (the /llms-full.txt text), refreshed hourly. Protected case studies are never included. */
async function getCorpus(): Promise<string> {
  if (corpus && Date.now() - corpus.at < CORPUS_TTL_MS) return corpus.text;
  const [{ pages, articles }, settings, footer] = await Promise.all([getSitemapEntries(), getLoading(), getFooter()]);
  const docs = await getArticleDocs(listedArticles(articles, process.env.SPACE));
  corpus = { text: buildLlmsFullTxt(buildProfile(settings, footer), pages, articles, docs, process.env.SPACE), at: Date.now() };
  return corpus.text;
}

function visitorKey(req: NextApiRequest): string {
  const forwarded = req.headers['x-forwarded-for'];
  const first = (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(',')[0]?.trim();
  return first || req.socket.remoteAddress || 'unknown';
}

/**
 * POST { question } → { messages }: A2UI v1.0 messages for one surface, built from the site's
 * catalog and grounded in published content. Off unless A2UI_AGENT_ENABLED is "true".
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ error: `Method ${req.method} Not Allowed` });
  }
  if (process.env.A2UI_AGENT_ENABLED !== 'true') {
    return res.status(503).json({ error: 'Questions are switched off.' });
  }

  const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
  if (question.length < 3 || question.length > MAX_QUESTION_LENGTH) {
    return res.status(400).json({ error: `Ask a question of 3 to ${MAX_QUESTION_LENGTH} characters.` });
  }

  const limit = check(visitorKey(req));
  if (!limit.ok) {
    res.setHeader('Retry-After', String(limit.retryAfterSeconds));
    const error = limit.reason === 'daily' ? 'No more questions today. Try again tomorrow.' : 'Too many questions. Try again in a few minutes.';
    return res.status(429).json({ error });
  }

  try {
    client ??= new Anthropic();
    const answer = await askAgent(client, question, await getCorpus());
    const surfaceId = `answer-${Date.now().toString(36)}`;
    return res.status(200).json({ surfaceId, messages: answerToMessages(answer, surfaceId, catalogId()) });
  } catch (error) {
    if (error instanceof AgentRefusal) return res.status(422).json({ error: "That question can't be answered here." });
    if (error instanceof AgentIncomplete) return res.status(502).json({ error: 'The answer was incomplete. Try a narrower question.' });
    if (error instanceof Anthropic.RateLimitError) return res.status(503).json({ error: 'Busy right now. Try again shortly.' });
    // The question isn't logged: visitors' words stay private.
    console.error('a2ui answer failed:', error instanceof Anthropic.APIError ? `${error.status} ${error.name}` : error);
    return res.status(502).json({ error: 'Something went wrong. Try again later.' });
  }
}
