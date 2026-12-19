import { describe, expect, it, vi } from 'vitest';
import type Anthropic from '@anthropic-ai/sdk';
import { createBlockReader, createLineReader } from '../../lib/a2ui/stream';
import { shapeGuard } from '../../lib/a2ui/rules';
import { AgentRefusal, blockMessage, streamAgent, surfaceStart } from '../../lib/a2ui/agent';
import { applyMessages, type Issue } from '../../lib/a2ui/surface';
import { blocksFromA2ui } from '../../lib/blocks/from-a2ui';
import type { Knowledge } from '../../lib/a2ui/knowledge';

const ANSWER = JSON.stringify({
  shape: 'work',
  blocks: [
    { component: 'Article', markdown: 'Braces {in} text, a "quote" and a \\\\ backslash.' },
    { component: 'CaseStudies', slugs: ['design-systems'], display: 'grid' },
    { component: 'List', items: [{ title: 'One' }, { title: 'Two' }] },
  ],
});

/** The text in chunks of every size from 1 to 40. */
function* splits(text: string) {
  for (let size = 1; size <= 40; size++) yield Array.from({ length: Math.ceil(text.length / size) }, (_, i) => text.slice(i * size, (i + 1) * size));
}

describe('block reader (lib/a2ui/stream.ts)', () => {
  it('returns each block once its closing brace arrives, however the text is split', () => {
    for (const chunks of splits(ANSWER)) {
      const reader = createBlockReader();
      const seen = chunks.flatMap((c) => reader.push(c).map((b) => b.component));
      expect(seen).toEqual(['Article', 'CaseStudies', 'List']);
      expect(reader.shape).toBe('work');
    }
  });

  it('gives a block before the next has finished', () => {
    const reader = createBlockReader();
    const cut = ANSWER.indexOf('"CaseStudies"') + 5;
    expect(reader.push(ANSWER.slice(0, cut)).map((b) => b.component)).toEqual(['Article']);
    expect(reader.push(ANSWER.slice(cut)).map((b) => b.component)).toEqual(['CaseStudies', 'List']);
  });

  it('reads JSON lines split across chunks, skipping broken ones', () => {
    const read = createLineReader();
    expect(read('{"type":"do')).toEqual([]);
    expect(read('ne"}\nnot json\n{"type":"start",')).toEqual([{ type: 'done' }]);
    expect(read('"surfaceId":"s","catalogId":"c","articles":{}}\n')).toEqual([{ type: 'start', surfaceId: 's', catalogId: 'c', articles: {} }]);
  });
});

describe('shape guard (lib/a2ui/rules.ts)', () => {
  it('checks blocks one at a time', () => {
    const check = shapeGuard('profile');
    expect(check({ component: 'Article' })).toBeNull();
    expect(check({ component: 'Quote' })).toMatch(/not in a "profile" answer/);
    expect(check({ component: 'CaseStudies' })).toBeNull();
  });
});

describe('streamed messages (lib/a2ui/agent.ts)', () => {
  it('build a surface that grows by one block a message', () => {
    const messages = [...surfaceStart('s', 'cat'), blockMessage('s', 0, { component: 'Article', markdown: 'Hi' }), blockMessage('s', 1, { component: 'Quote', text: 'Q' })];
    const issues: Issue[] = [];
    const surface = applyMessages(messages, issues).s;
    expect(surface.components.root.children).toEqual(['block-1', 'block-2']);
    expect(blocksFromA2ui(surface, { catalogId: 'cat', articles: {} }, issues).map((b) => b.type)).toEqual(['article', 'quote']);
    expect(issues).toEqual([]);
  });
});

const knowledge: Knowledge = { index: 'INDEX', items: [] };

function fakeStream(text: string, final: Partial<Anthropic.Beta.BetaMessage> = {}) {
  const events = [...text].reduce<string[]>((acc, c, i) => (i % 9 ? ((acc[acc.length - 1] += c), acc) : [...acc, c]), []);
  const stream = vi.fn(() => ({
    async *[Symbol.asyncIterator]() {
      for (const t of events) yield { type: 'content_block_delta', delta: { type: 'text_delta', text: t } };
    },
    finalMessage: async () => ({ stop_reason: 'end_turn', model: 'm', usage: { input_tokens: 10, output_tokens: 5 }, ...final }),
  }));
  return { client: { beta: { messages: { stream } } } as unknown as Anthropic, stream };
}

describe('streamAgent', () => {
  it('hands over each allowed block as it completes, and reports the dropped', async () => {
    const answer = JSON.stringify({ shape: 'none', blocks: [{ component: 'Article', markdown: 'No.' }, { component: 'CaseStudies', slugs: [] }] });
    const { client, stream } = fakeStream(answer);
    const blocks: string[] = [];
    const dropped: string[] = [];
    const result = await streamAgent(client, 'Weather?', knowledge, { onBlock: (b) => blocks.push(b.component), onDropped: (r) => dropped.push(r) });
    expect(blocks).toEqual(['Article']);
    expect(dropped).toHaveLength(1);
    expect(result).toMatchObject({ shape: 'none', count: 1, usage: { input: 10, output: 5 } });
    expect((stream.mock.calls[0] as unknown[])[0]).toMatchObject({ output_config: { format: { type: 'json_schema' } } });
  });

  it('throws on a refusal, after any blocks already sent', async () => {
    const { client } = fakeStream('{"shape":"work","blocks":[', { stop_reason: 'refusal' });
    await expect(streamAgent(client, 'q?', knowledge, { onBlock: () => {} })).rejects.toBeInstanceOf(AgentRefusal);
  });
});
