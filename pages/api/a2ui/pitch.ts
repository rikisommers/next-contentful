import Anthropic from '@anthropic-ai/sdk';
import type { NextApiRequest, NextApiResponse } from 'next';
import { devOnly } from '../../../lib/dev-only';
import { catalogId } from '../../../lib/a2ui/catalog';
import { AgentIncomplete, AgentRefusal, answerToMessages } from '../../../lib/a2ui/agent';
import { MAX_JOB_AD_LENGTH, MAX_NOTE_LENGTH, MAX_PITCH_BLOCKS, generatePitch } from '../../../lib/a2ui/pitch';
import { getCorpus } from '../../../lib/a2ui/corpus';

let client: Anthropic | null = null;

/**
 * POST { jobAd, note?, nameCompany } → { role, company, matches, surfaceId, messages }.
 * Development only: the owner generates and reviews a pitch before sending it.
 */
async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ error: `Method ${req.method} Not Allowed` });
  }
  const jobAd = typeof req.body?.jobAd === 'string' ? req.body.jobAd.trim() : '';
  const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, MAX_NOTE_LENGTH) : '';
  if (jobAd.length < 50 || jobAd.length > MAX_JOB_AD_LENGTH) {
    return res.status(400).json({ error: `Paste a job ad of 50 to ${MAX_JOB_AD_LENGTH.toLocaleString('en')} characters.` });
  }

  try {
    client ??= new Anthropic();
    const pitch = await generatePitch(client, { jobAd, note, nameCompany: req.body?.nameCompany !== false }, await getCorpus());
    const surfaceId = `pitch-${Date.now().toString(36)}`;
    return res.status(200).json({
      role: pitch.role ?? '',
      company: pitch.company ?? '',
      matches: Array.isArray(pitch.matches) ? pitch.matches : [],
      surfaceId,
      messages: answerToMessages(pitch, surfaceId, catalogId(), MAX_PITCH_BLOCKS),
    });
  } catch (error) {
    if (error instanceof AgentRefusal) return res.status(422).json({ error: 'The model declined this job ad.' });
    if (error instanceof AgentIncomplete) return res.status(502).json({ error: 'The pitch was incomplete. Try a shorter ad.' });
    if (error instanceof Anthropic.AuthenticationError) return res.status(503).json({ error: 'Set ANTHROPIC_API_KEY in .env.local and restart the dev server.' });
    if (error instanceof Anthropic.APIError) return res.status(502).json({ error: `Claude API error ${error.status}.` });
    // Thrown when no credentials are configured.
    if (error instanceof Anthropic.AnthropicError) return res.status(503).json({ error: 'Set ANTHROPIC_API_KEY in .env.local and restart the dev server.' });
    throw error;
  }
}

export default devOnly(handler);
