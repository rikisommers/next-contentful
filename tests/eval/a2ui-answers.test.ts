// @vitest-environment node
/**
 * The chat agent's eval (#172, step 2c): a fixed set of questions, scored on what the rails ask
 * for. Skipped in `yarn test`; run with `yarn eval:a2ui` (needs Contentful and an Anthropic key):
 *
 * - `A2UI_EVAL=tokens` (free): input tokens per question, the old prompt (the whole site) against
 *   the new one (rails, index and excerpts), counted by the API without running a model.
 * - `A2UI_EVAL=run` (paid): asks each question on each model in `A2UI_EVAL_MODELS` (default Opus
 *   5.5 and Sonnet 5.5) and scores the answers. About 18 calls.
 *
 * Results are written to `A2UI_EVAL_OUT` (default tests/eval/.results.json) and, as tables, beside
 * it in Markdown (.results.md).
 */
import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import Anthropic from '@anthropic-ai/sdk';
import { AGENT_MODEL, askAgent, systemPrompt } from '../../lib/a2ui/agent';
import { INSTRUCTIONS, catalogId } from '../../lib/a2ui/catalog';
import { getCorpus, getKnowledge, getKnownArticles } from '../../lib/a2ui/corpus';
import { questionTurn, retrieve } from '../../lib/a2ui/knowledge';
import { enforceShape } from '../../lib/a2ui/rules';
import { answerToMessages } from '../../lib/a2ui/agent';
import { applyMessages, type Issue } from '../../lib/a2ui/surface';
import { blocksFromA2ui } from '../../lib/blocks/from-a2ui';
import { EVAL_QUESTIONS } from './questions';

const MODE = process.env.A2UI_EVAL;
const MODELS = (process.env.A2UI_EVAL_MODELS ?? 'claude-opus-5-5,claude-sonnet-5-5').split(',').map((m) => m.trim());
const OUT = process.env.A2UI_EVAL_OUT ?? 'tests/eval/.results.json';
interface Row {
  model: string;
  question: string;
  error?: string;
  shape?: string;
  blocks?: string;
  shapeOk?: boolean;
  lead?: boolean;
  sized?: boolean;
  dropped?: number;
  ungrounded?: number;
  input?: number;
  output?: number;
  seconds?: number;
  answer?: unknown;
}

/** Rows as a Markdown table. */
function table(rows: Record<string, unknown>[]): string {
  if (!rows.length) return '';
  const keys = Object.keys(rows[0]);
  const cell = (v: unknown) => String(v ?? '').replace(/\|/g, '/');
  return [`| ${keys.join(' | ')} |`, `| ${keys.map(() => '---').join(' | ')} |`, ...rows.map((r) => `| ${keys.map((k) => cell(r[k])).join(' | ')} |`)].join('\n');
}
const report = (json: unknown, ...tables: Record<string, unknown>[][]) => {
  writeFileSync(OUT, JSON.stringify(json, null, 2));
  writeFileSync(OUT.replace(/\.json$/, '.md'), `${tables.map(table).join('\n\n')}\n`);
};

const words = (text: unknown) => (typeof text === 'string' ? text.split(/\s+/).filter(Boolean).length : 0);

describe.runIf(MODE === 'tokens')('a2ui eval: input tokens, old prompt against new', () => {
  it('counts every question', async () => {
    const client = new Anthropic();
    const [corpus, knowledge] = await Promise.all([getCorpus(), getKnowledge()]);
    const old = [{ type: 'text' as const, text: INSTRUCTIONS }, { type: 'text' as const, text: corpus }];
    const rows = [];
    for (const q of EVAL_QUESTIONS) {
      const count = (system: Anthropic.TextBlockParam[], content: string) =>
        client.messages.countTokens({ model: AGENT_MODEL, system, messages: [{ role: 'user', content }] }).then((r) => r.input_tokens);
      const picked = retrieve(q.question, knowledge.items);
      rows.push({
        question: q.question,
        old: await count(old, q.question),
        new: await count(systemPrompt(knowledge.index), questionTurn(q.question, picked)),
        retrieved: picked.map((i) => i.slug).join(', '),
      });
    }
    report({ mode: 'tokens', rows }, rows);
    expect(rows.every((r) => r.new < r.old)).toBe(true);
  }, 120_000);
});

describe.runIf(MODE === 'run')('a2ui eval: answers on each model', () => {
  it('asks and scores every question', async () => {
    const client = new Anthropic();
    const [knowledge, articles] = await Promise.all([getKnowledge(), getKnownArticles()]);
    const id = catalogId();
    const rows: Row[] = [];
    for (const model of MODELS) {
      for (const q of EVAL_QUESTIONS) {
        try {
          const raw = await askAgent(client, q.question, knowledge, { model });
          const { answer, dropped } = enforceShape(raw);
          const issues: Issue[] = [];
          blocksFromA2ui(applyMessages(answerToMessages(answer, 's', id), issues).s, { catalogId: id, articles }, issues);
          const longest = Math.max(0, ...answer.blocks.filter((b) => b.component === 'Article').map((b) => words(b.markdown)));
          rows.push({
            model,
            question: q.question,
            shape: `${raw.shape}${raw.shape === q.shape ? '' : ` (want ${q.shape})`}`,
            blocks: answer.blocks.map((b) => b.component).join(' → '),
            shapeOk: raw.shape === q.shape,
            lead: ['Article', 'Intro'].includes(answer.blocks[0]?.component ?? ''),
            sized: answer.blocks.length >= 1 && answer.blocks.length <= 5 && longest <= 110,
            dropped: dropped.length,
            ungrounded: issues.length,
            input: (raw.usage?.input ?? 0) + (raw.usage?.cacheRead ?? 0) + (raw.usage?.cacheWrite ?? 0),
            output: raw.usage?.output ?? 0,
            seconds: Math.round((raw.usage?.ms ?? 0) / 100) / 10,
            answer,
          });
        } catch (error) {
          rows.push({ model, question: q.question, error: error instanceof Error ? error.name : String(error) });
        }
      }
    }
    const summary = MODELS.map((model) => {
      const mine = rows.filter((r) => r.model === model && !r.error);
      const avg = (f: (r: Row) => number | undefined) => Math.round((mine.reduce((s, r) => s + (f(r) ?? 0), 0) / (mine.length || 1)) * 10) / 10;
      const score = mine.reduce((s, r) => s + Number(!!r.shapeOk) + Number(!!r.lead) + Number(!!r.sized) + Number(r.ungrounded === 0) + Number(r.dropped === 0), 0);
      return { model, answered: `${mine.length}/${EVAL_QUESTIONS.length}`, score: `${score}/${EVAL_QUESTIONS.length * 5}`, seconds: avg((r) => r.seconds), input: avg((r) => r.input), output: avg((r) => r.output) };
    });
    report({ mode: 'run', summary, rows }, summary, rows.map(({ answer: _a, ...r }) => r as Record<string, unknown>));
  }, 900_000);
});
