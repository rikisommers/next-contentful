/**
 * Reads the chat agent's JSON answer while it streams: the shape as soon as it's written, then
 * each block of `blocks` the moment its closing brace arrives, so the canvas can draw a tile
 * while the model writes the next. Works on any split of the text into chunks.
 * @module lib/a2ui/stream
 */

import type { A2uiMessage } from './surface';
import type { ArticleSummary } from '../blocks/types';

/** One line of the answer API's stream (`pages/api/a2ui/answer.ts`). */
export type AnswerLine =
  | { type: 'start'; surfaceId: string; catalogId: string; articles: Record<string, ArticleSummary> }
  | { type: 'message'; message: A2uiMessage }
  | { type: 'dropped'; reason: string }
  | { type: 'done' }
  | { type: 'error'; error: string };

/** Splits a stream of text into its JSON lines; a line that doesn't parse is skipped. */
export function createLineReader(): (text: string) => AnswerLine[] {
  let rest = '';
  return (text) => {
    const lines = (rest + text).split('\n');
    rest = lines.pop() ?? '';
    return lines.flatMap((line) => {
      if (!line.trim()) return [];
      try {
        return [JSON.parse(line) as AnswerLine];
      } catch {
        return [];
      }
    });
  };
}

export interface StreamedBlock {
  component: string;
  [prop: string]: unknown;
}

export interface BlockReader {
  /** Feeds more of the answer's text; returns the blocks it completed. */
  push(text: string): StreamedBlock[];
  /** The answer's shape, once written. */
  readonly shape: string | undefined;
}

const SHAPE = /"shape"\s*:\s*"([^"\\]*)"/;
const BLOCKS = /"blocks"\s*:\s*\[/;

export function createBlockReader(): BlockReader {
  let buffer = '';
  let shape: string | undefined;
  let start = -1; // where the blocks array's items begin
  let pos = 0; // how far the scan has read
  let depth = 0; // object depth inside the array
  let inString = false;
  let escaped = false;
  let blockStart = -1;

  return {
    get shape() {
      return shape;
    },
    push(text) {
      buffer += text;
      if (shape === undefined) shape = SHAPE.exec(buffer)?.[1];
      if (start < 0) {
        const m = BLOCKS.exec(buffer);
        if (!m) return [];
        start = pos = m.index + m[0].length;
      }
      const done: StreamedBlock[] = [];
      for (; pos < buffer.length; pos++) {
        const c = buffer[pos];
        if (inString) {
          if (escaped) escaped = false;
          else if (c === '\\') escaped = true;
          else if (c === '"') inString = false;
          continue;
        }
        if (c === '"') inString = true;
        else if (c === '{' || c === '[') {
          if (depth === 0 && c === '{') blockStart = pos;
          depth++;
        } else if (c === '}' || c === ']') {
          if (depth === 0) break; // the end of the blocks array
          depth--;
          if (depth === 0 && c === '}' && blockStart >= 0) {
            try {
              const block = JSON.parse(buffer.slice(blockStart, pos + 1));
              if (block && typeof block.component === 'string') done.push(block);
            } catch {
              // A malformed block is skipped; the rest still stream.
            }
            blockStart = -1;
          }
        }
      }
      return done;
    },
  };
}
