/**
 * The A2UI agent: answers a visitor's question about the work with a page built from the
 * catalog's blocks, grounded in the site's published content.
 *
 * The model returns the blocks as JSON (structured outputs, from `answerSchema()`, derived from
 * the catalog so the two never drift). The server wraps them in A2UI messages with a `Page`
 * root, and the client renders them through `lib/blocks/from-a2ui.ts`, which drops anything
 * ungrounded (unknown slugs, non-Contentful images, non-https links).
 * @module lib/a2ui/agent
 */
import type Anthropic from '@anthropic-ai/sdk';
import { A2UI_VERSION, COMPONENTS } from './catalog';
import type { A2uiMessage, ComponentInstance } from './surface';
import { ANSWER_SHAPES, CHAT_BLOCKS, SHAPE_NAMES, answerRules } from './rules';
import { questionTurn, retrieve, type Knowledge } from './knowledge';
import { createBlockReader, type StreamedBlock } from './stream';
import { shapeGuard } from './rules';

/** The chat agent's model: Sonnet 5.5 matched Opus 5.5 on the eval with the rails, faster and at half the price. */
export const AGENT_MODEL = 'claude-sonnet-5-5';
/** The pitch generator's model (not covered by the eval). */
export const PITCH_MODEL = 'claude-opus-5-5';
/** The chat model: `AGENT_MODEL`, or `A2UI_MODEL` to compare another (e.g. claude-opus-5-5). */
export const agentModel = (): string => process.env.A2UI_MODEL?.trim() || AGENT_MODEL;
export const MAX_QUESTION_LENGTH = 300;
const MAX_BLOCKS = 8;
const MAX_TOKENS = 8000;

type Schema = Record<string, unknown>;

const IMAGE_SCHEMA: Schema = {
  type: 'object',
  properties: {
    url: { type: 'string', description: 'The image URL exactly as it appears in the content.' },
    alt: { type: 'string', description: 'What the image shows.' },
  },
  required: ['url', 'alt'],
  additionalProperties: false,
};

/**
 * A catalog schema node in the subset structured outputs accept: shared A2UI types become plain
 * strings (the model writes literals, not data bindings), catalog-only keywords are dropped,
 * and every object is closed.
 */
function toOutputSchema(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(toOutputSchema);
  if (!node || typeof node !== 'object') return node;
  const { $ref, description, allowedParents: _parents, default: _default, maxItems: _max, ...rest } = node as Schema;
  if (typeof $ref === 'string') {
    const name = $ref.split('/').pop();
    const base = name === 'Image' ? IMAGE_SCHEMA : name === 'DynamicStringList' ? { type: 'array', items: { type: 'string' } } : { type: 'string' };
    return description ? { ...base, description } : base;
  }
  const out: Schema = Object.fromEntries(Object.entries(rest).map(([k, v]) => [k, toOutputSchema(v)]));
  if (description) out.description = description;
  if (out.type === 'object') out.additionalProperties = false;
  return out;
}

/** Catalog blocks (every one except Page, or the names given) as structured-output schemas. */
export function blockSchemas(names?: string[]): Schema[] {
  return Object.entries(COMPONENTS)
    .filter(([name]) => name !== 'Page' && (!names || names.includes(name)))
    .map(([, schema]) => toOutputSchema(schema) as Schema);
}

/**
 * The JSON the chat agent answers with: the answer's shape (lib/a2ui/rules.ts), then the Page's
 * blocks in order (the server adds the Page). Only the blocks a chat answer may use.
 */
export function answerSchema(): Schema {
  return {
    type: 'object',
    properties: {
      shape: { type: 'string', enum: SHAPE_NAMES, description: SHAPE_NAMES.map((n) => `${n}: the question ${ANSWER_SHAPES[n].when}`).join('; ') },
      blocks: { type: 'array', description: 'The answer\'s blocks, in the shape\'s order (2 to 5).', items: { anyOf: blockSchemas(CHAT_BLOCKS) } },
    },
    required: ['shape', 'blocks'],
    additionalProperties: false,
  };
}

/** What the model returns, with what the call used (for the eval and logs). */
export interface AgentAnswer {
  shape?: string;
  blocks: { component: string; [prop: string]: unknown }[];
  usage?: AgentUsage;
}

export interface AgentUsage {
  model: string;
  input: number;
  cacheRead: number;
  cacheWrite: number;
  output: number;
  ms: number;
}

/** The system prompt: the rails (lib/a2ui/rules.ts), then the index, both cached between questions. */
export function systemPrompt(index: string): Anthropic.Beta.BetaTextBlockParam[] {
  return [
    { type: 'text', text: answerRules() },
    { type: 'text', text: index, cache_control: { type: 'ephemeral', ttl: '1h' } },
  ];
}

/** Wraps the model's blocks in A2UI messages: a surface with a Page root, then the blocks. */
export function answerToMessages(answer: AgentAnswer, surfaceId: string, catalogId: string, maxBlocks = MAX_BLOCKS): A2uiMessage[] {
  const blocks = (Array.isArray(answer?.blocks) ? answer.blocks : [])
    .filter((b) => b && typeof b.component === 'string' && b.component !== 'Page')
    .slice(0, maxBlocks);
  const components: ComponentInstance[] = blocks.map((b, i) => ({ ...b, id: `block-${i + 1}` }) as ComponentInstance);
  return [
    { version: A2UI_VERSION, createSurface: { surfaceId, catalogId } },
    {
      version: A2UI_VERSION,
      updateComponents: {
        surfaceId,
        components: [{ id: 'root', component: 'Page', children: components.map((c) => c.id) }, ...components],
      },
    },
  ];
}

/** A streamed answer's first message: its surface, with an empty Page. */
export function surfaceStart(surfaceId: string, catalogId: string): A2uiMessage[] {
  return [
    { version: A2UI_VERSION, createSurface: { surfaceId, catalogId } },
    { version: A2UI_VERSION, updateComponents: { surfaceId, components: [{ id: 'root', component: 'Page', children: [] }] } },
  ];
}

/** One more block of a streamed answer: the Page's children so far, and the block. */
export function blockMessage(surfaceId: string, index: number, block: StreamedBlock): A2uiMessage {
  const children = Array.from({ length: index + 1 }, (_, i) => `block-${i + 1}`);
  return {
    version: A2UI_VERSION,
    updateComponents: {
      surfaceId,
      components: [{ id: 'root', component: 'Page', children }, { ...block, id: `block-${index + 1}` } as ComponentInstance],
    },
  };
}

export class AgentRefusal extends Error {}
export class AgentIncomplete extends Error {}

/**
 * One structured-output call. Throws AgentRefusal or AgentIncomplete when there's no usable
 * answer; API errors pass through.
 */
export async function requestJson<T>(
  client: Anthropic,
  { system, user, schema, effort = 'low', maxTokens = MAX_TOKENS, model = agentModel() }: { system: Anthropic.Beta.BetaTextBlockParam[]; user: string; schema: Schema; effort?: 'low' | 'medium' | 'high'; maxTokens?: number; model?: string }
): Promise<T & { usage?: AgentUsage }> {
  const started = Date.now();
  const response = await client.beta.messages.create({
    model,
    max_tokens: maxTokens,
    // On a safety decline the API retries on a fallback model in the same call.
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort, format: { type: 'json_schema', schema } },
    system,
    messages: [{ role: 'user', content: user }],
  });
  if (response.stop_reason === 'refusal') throw new AgentRefusal('declined');
  if (response.stop_reason === 'max_tokens') throw new AgentIncomplete('too long');
  const text = response.content.find((b): b is Anthropic.Beta.BetaTextBlock => b.type === 'text')?.text;
  let parsed: T;
  try {
    parsed = JSON.parse(text ?? '') as T;
  } catch {
    throw new AgentIncomplete('no JSON');
  }
  const u = response.usage;
  const usage: AgentUsage | undefined = u && {
    model: response.model ?? model,
    input: u.input_tokens ?? 0,
    cacheRead: u.cache_read_input_tokens ?? 0,
    cacheWrite: u.cache_creation_input_tokens ?? 0,
    output: u.output_tokens ?? 0,
    ms: Date.now() - started,
  };
  return (parsed && typeof parsed === 'object' ? Object.assign(parsed, { usage }) : parsed) as T & { usage?: AgentUsage };
}

/** What a streamed answer reports as it goes. */
export interface StreamHandlers {
  /** A block the shape allows, as soon as it's complete. */
  onBlock(block: StreamedBlock, index: number): void;
  /** A block the shape refused (development). */
  onDropped?(reason: string): void;
  signal?: AbortSignal;
}

/**
 * Streams the answer to a visitor's question: each block reaches `onBlock` as soon as the model
 * finishes it, held to the answer's shape. Resolves with the shape and usage; throws
 * AgentRefusal or AgentIncomplete like `requestJson` (blocks already sent stay sent).
 */
export async function streamAgent(
  client: Anthropic,
  question: string,
  knowledge: Knowledge,
  { onBlock, onDropped, signal }: StreamHandlers,
  { model = agentModel(), effort = 'low' }: { model?: string; effort?: 'low' | 'medium' | 'high' } = {}
): Promise<{ shape?: string; count: number; usage?: AgentUsage }> {
  const started = Date.now();
  const user = questionTurn(question, retrieve(question, knowledge.items));
  const stream = client.beta.messages.stream(
    {
      model,
      max_tokens: MAX_TOKENS,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort, format: { type: 'json_schema', schema: answerSchema() } },
      system: systemPrompt(knowledge.index),
      messages: [{ role: 'user', content: user }],
    },
    { signal }
  );
  const reader = createBlockReader();
  let check: ReturnType<typeof shapeGuard> | null = null;
  let count = 0;
  for await (const event of stream) {
    if (event.type !== 'content_block_delta' || event.delta.type !== 'text_delta') continue;
    for (const block of reader.push(event.delta.text)) {
      check ??= shapeGuard(reader.shape);
      const reason = check(block);
      if (reason) onDropped?.(reason);
      else onBlock(block, count++);
    }
  }
  const final = await stream.finalMessage();
  if (final.stop_reason === 'refusal') throw new AgentRefusal('declined');
  if (final.stop_reason === 'max_tokens') throw new AgentIncomplete('too long');
  if (!count && reader.shape === undefined) throw new AgentIncomplete('no JSON');
  const u = final.usage;
  return {
    shape: reader.shape,
    count,
    usage: u && {
      model: final.model ?? model,
      input: u.input_tokens ?? 0,
      cacheRead: u.cache_read_input_tokens ?? 0,
      cacheWrite: u.cache_creation_input_tokens ?? 0,
      output: u.output_tokens ?? 0,
      ms: Date.now() - started,
    },
  };
}

/**
 * Answers a visitor's question with blocks: the rails and index in the system prompt, the
 * excerpts of the best-matching case studies and the question in the user turn.
 */
export function askAgent(client: Anthropic, question: string, knowledge: Knowledge, { model, effort }: { model?: string; effort?: 'low' | 'medium' | 'high' } = {}): Promise<AgentAnswer> {
  const user = questionTurn(question, retrieve(question, knowledge.items));
  return requestJson<AgentAnswer>(client, { system: systemPrompt(knowledge.index), user, schema: answerSchema(), model, effort });
}
