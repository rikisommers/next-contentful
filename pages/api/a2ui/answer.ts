import Anthropic from '@anthropic-ai/sdk';
import type { NextApiRequest, NextApiResponse } from 'next';
import { catalogId } from '../../../lib/a2ui/catalog';
import { AgentIncomplete, AgentRefusal, MAX_QUESTION_LENGTH, blockMessage, streamAgent, surfaceStart } from '../../../lib/a2ui/agent';
import type { AnswerLine } from '../../../lib/a2ui/stream';
import { createLimiter, limitsFromEnv } from '../../../lib/a2ui/limits';
import { getKnowledge, getKnownArticles } from '../../../lib/a2ui/corpus';
import { isEnabled } from '../../../lib/flags';

let client: Anthropic | null = null;
const IS_DEV = process.env.NODE_ENV === 'development';
const check = createLimiter(limitsFromEnv());

function visitorKey(req: NextApiRequest): string {
  const forwarded = req.headers['x-forwarded-for'];
  const first = (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(',')[0]?.trim();
  return first || req.socket.remoteAddress || 'unknown';
}

/**
 * POST { question } → a stream of JSON lines (`AnswerLine`, lib/a2ui/stream.ts): `start` (the
 * surface, catalog id and known case studies, for grounding in the browser), then `message` for
 * each A2UI v1.0 message (the surface, then one per block as the model finishes it), then `done`,
 * or `error` with text for the visitor. Errors before the stream starts (off, length, limits) are
 * `{ error }` with a status. Off unless the a2uiAgent flag is on (lib/flags.ts).
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ error: `Method ${req.method} Not Allowed` });
  }
  if (!isEnabled('a2uiAgent')) {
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

  const write = (line: AnswerLine) => res.write(`${JSON.stringify(line)}\n`);
  const controller = new AbortController();
  res.on('close', () => controller.abort());

  try {
    client ??= new Anthropic();
    const [knowledge, articles] = await Promise.all([getKnowledge(), getKnownArticles()]);
    const surfaceId = `answer-${Date.now().toString(36)}`;
    const id = catalogId();
    res.writeHead(200, { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' });
    write({ type: 'start', surfaceId, catalogId: id, articles });
    for (const message of surfaceStart(surfaceId, id)) write({ type: 'message', message });
    await streamAgent(client, question, knowledge, {
      signal: controller.signal,
      onBlock: (block, index) => write({ type: 'message', message: blockMessage(surfaceId, index, block) }),
      onDropped: (reason) => IS_DEV && write({ type: 'dropped', reason }),
    });
    write({ type: 'done' });
  } catch (error) {
    if (controller.signal.aborted) return res.end();
    const message = errorText(error);
    if (!res.headersSent) return res.status(message.status).json({ error: message.text });
    write({ type: 'error', error: message.text });
  }
  res.end();
}

/** What a visitor is told when an answer fails, and the status when nothing has streamed yet. */
function errorText(error: unknown): { status: number; text: string } {
  if (error instanceof AgentRefusal) return { status: 422, text: "That question can't be answered here." };
  if (error instanceof AgentIncomplete) return { status: 502, text: 'The answer was incomplete. Try a narrower question.' };
  if (error instanceof Anthropic.RateLimitError) return { status: 503, text: 'Busy right now. Try again shortly.' };
  // The question isn't logged: visitors' words stay private.
  console.error('a2ui answer failed:', error instanceof Anthropic.APIError ? `${error.status} ${error.name}` : error);
  return { status: 502, text: 'Something went wrong. Try again later.' };
}
