import { render } from 'lit';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderMarkdown, safeHref } from '../../elements/components/markdown';
import '../../elements/components/pf-prompt-container';
import type { PfPromptContainer } from '../../elements/components/pf-prompt-container';
import type { PfPromptInput } from '../../elements/components/pf-prompt-input';
import type { PfPromptMessage } from '../../elements/components/pf-prompt-message';
import type { PfPromptThread } from '../../elements/components/pf-prompt-thread';

afterEach(() => {
  document.body.replaceChildren();
  vi.useRealTimers();
});

const md = (source: string): HTMLElement => {
  const box = document.createElement('div');
  render(renderMarkdown(source), box);
  return box;
};
const clean = (box: HTMLElement) => box.innerHTML.replace(/<!--[^>]*-->/g, '').replace(/\s+</g, '<').replace(/>\s+/g, '>');

describe('renderMarkdown', () => {
  it('renders blocks and inline marks', () => {
    const box = md('# Title\n\nSome **bold**, *italic*, `code` and ~~old~~.\n\n- one\n- two\n  - nested\n\n1. first\n2. second\n\n> quoted\n\n```ts\nconst a = 1;\n```\n\n---');
    expect(box.querySelector('h1')?.textContent).toBe('Title');
    expect(box.querySelector('strong')?.textContent).toBe('bold');
    expect(box.querySelector('em')?.textContent).toBe('italic');
    expect(box.querySelector('p code')?.textContent).toBe('code');
    expect(box.querySelector('s')?.textContent).toBe('old');
    expect(Array.from(box.querySelectorAll(':scope > ul > li')).map((li) => li.textContent!.trim())).toEqual(['one', 'twonested']);
    expect(box.querySelector('ul ul li')?.textContent).toBe('nested');
    expect(box.querySelectorAll('ol li')).toHaveLength(2);
    expect(box.querySelector('blockquote p')?.textContent).toBe('quoted');
    expect(box.querySelector('pre code')?.textContent).toBe('const a = 1;');
    expect(box.querySelector('pre code')?.getAttribute('data-language')).toBe('ts');
    expect(box.querySelector('hr')).not.toBeNull();
  });

  it('renders tables with alignment', () => {
    const box = md('| Name | Count |\n| :-- | --: |\n| a | 1 |\n| b | 2 |');
    expect(Array.from(box.querySelectorAll('th')).map((th) => th.textContent)).toEqual(['Name', 'Count']);
    expect(box.querySelectorAll('tbody tr')).toHaveLength(2);
    expect(box.querySelector('td:last-child')?.getAttribute('style')).toBe('text-align:right');
  });

  it('never turns text into elements, and keeps only safe links', () => {
    const box = md('<img src=x onerror="alert(1)"> [ok](https://example.com) [bad](javascript:alert(1)) [local](/work)');
    expect(box.querySelector('img')).toBeNull();
    expect(box.textContent).toContain('<img src=x onerror="alert(1)">');
    const links = Array.from(box.querySelectorAll('a')).map((a) => a.getAttribute('href'));
    expect(links).toEqual(['https://example.com', '/work']);
    expect(box.textContent).toContain('bad');
    expect(safeHref('//evil.example')).toBeUndefined();
    expect(safeHref('mailto:a@b.c')).toBe('mailto:a@b.c');
  });

  it('renders unfinished streamed text as it stands', () => {
    expect(clean(md('Half **bold'))).toBe('<p>Half **bold</p>');
    expect(md('```js\nlet a').querySelector('pre code')?.textContent).toBe('let a');
  });
});

const mount = async <T extends HTMLElement & { updateComplete: Promise<boolean> }>(markup: string, tag: string): Promise<T> => {
  document.body.innerHTML = markup;
  const el = document.querySelector(tag) as T;
  await el.updateComplete;
  return el;
};

describe('pf-prompt-message', () => {
  it('shows a user message as plain text with its name', async () => {
    const el = await mount<PfPromptMessage>('<pf-prompt-message name="Ana" content="**not bold**"></pf-prompt-message>', 'pf-prompt-message');
    const root = el.shadowRoot!;
    expect(el.sender).toBe('user');
    expect(root.querySelector('[data-name="message-name"]')?.textContent).toBe('Ana');
    expect(root.querySelector('[data-name="message-content"]')?.textContent).toContain('**not bold**');
    expect(root.querySelector('strong')).toBeNull();
  });

  it('reveals an assistant message word by word, extending as more streams in', async () => {
    vi.useFakeTimers();
    const el = await mount<PfPromptMessage>('<pf-prompt-message sender="assistant" content="One two"></pf-prompt-message>', 'pf-prompt-message');
    expect(el._shown).toBe('');
    await vi.advanceTimersByTimeAsync(40);
    expect(el._shown).toBe('One');
    el.content = 'One two three';
    await vi.advanceTimersByTimeAsync(200);
    expect(el._shown).toBe('One two three');
    el.content = 'Different';
    await vi.advanceTimersByTimeAsync(200);
    expect(el._shown).toBe('Different');
  });

  it('shows Markdown at once with animation="none"', async () => {
    const el = await mount<PfPromptMessage>('<pf-prompt-message sender="assistant" animation="none" content="A **b**"></pf-prompt-message>', 'pf-prompt-message');
    expect(el.shadowRoot!.querySelector('strong')?.textContent).toBe('b');
  });

  it('shows the actions for its sender and fires their events with the id', async () => {
    const el = await mount<PfPromptMessage>('<pf-prompt-message sender="assistant" animation="none" message-id="m1" content="Hi" votable copyable editable></pf-prompt-message>', 'pf-prompt-message');
    const root = el.shadowRoot!;
    expect(root.querySelector('[data-name="edit-button"]')).toBeNull();
    const votes: unknown[] = [];
    el.addEventListener('pf-vote', (e) => votes.push((e as CustomEvent).detail));
    root.querySelector<HTMLButtonElement>('[data-name="vote-up-button"]')!.click();
    el.score = 1;
    await el.updateComplete;
    expect(root.querySelector('[data-name="vote-up-button"]')?.getAttribute('aria-pressed')).toBe('true');
    root.querySelector<HTMLButtonElement>('[data-name="vote-up-button"]')!.click();
    expect(votes).toEqual([{ messageId: 'm1', score: 1 }, { messageId: 'm1', score: 0 }]);
    const copies: unknown[] = [];
    el.addEventListener('pf-copy', (e) => copies.push((e as CustomEvent).detail));
    root.querySelector<HTMLButtonElement>('[data-name="copy-button"]')!.click();
    expect(copies).toEqual([{ messageId: 'm1', content: 'Hi' }]);
  });

  it('shows the error with a retry button, and the typing indicator while loading', async () => {
    const el = await mount<PfPromptMessage>('<pf-prompt-message sender="assistant" message-id="m2" error error-message="Timed out"></pf-prompt-message>', 'pf-prompt-message');
    const root = el.shadowRoot!;
    expect(root.querySelector('[data-name="error-content"]')?.textContent).toBe('Timed out');
    const retries: unknown[] = [];
    el.addEventListener('pf-retry', (e) => retries.push((e as CustomEvent).detail));
    root.querySelector<HTMLButtonElement>('[data-name="retry-button"]')!.click();
    expect(retries).toEqual([{ messageId: 'm2' }]);
    el.error = false;
    el.loading = true;
    await el.updateComplete;
    expect(root.querySelector('[role="status"]')?.getAttribute('aria-label')).toBe('Typing');
    expect(root.querySelector('[data-name="message-actions"]')).toBeNull();
  });
});

describe('pf-prompt-input', () => {
  it('sends on Enter, trimmed, and empties; Shift+Enter does not send', async () => {
    const el = await mount<PfPromptInput>('<pf-prompt-input label="Ask"></pf-prompt-input>', 'pf-prompt-input');
    const area = el.shadowRoot!.querySelector('textarea')!;
    const sent: unknown[] = [];
    el.addEventListener('pf-submit', (e) => sent.push((e as CustomEvent).detail));
    area.value = '  hello ';
    area.dispatchEvent(new Event('input'));
    area.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', shiftKey: true }));
    expect(sent).toEqual([]);
    area.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(sent).toEqual([{ value: 'hello' }]);
    expect(el.value).toBe('');
  });

  it('keeps the text when pf-submit is cancelled', async () => {
    const el = await mount<PfPromptInput>('<pf-prompt-input value="hi"></pf-prompt-input>', 'pf-prompt-input');
    el.addEventListener('pf-submit', (e) => e.preventDefault());
    el.send();
    expect(el.value).toBe('hi');
  });

  it('is invalid over max-length and will not send; the placeholder names it without a label', async () => {
    const el = await mount<PfPromptInput>('<pf-prompt-input max-length="3" value="toolong" error-text="Too long"></pf-prompt-input>', 'pf-prompt-input');
    const root = el.shadowRoot!;
    expect(el.invalid).toBe(true);
    expect(root.querySelector('[data-name="error-text"]')?.textContent).toBe('Too long');
    expect(root.querySelector<HTMLButtonElement>('[data-name="prompt-send-button"]')!.disabled).toBe(true);
    expect(root.querySelector('textarea')!.getAttribute('aria-label')).toBe('Enter your message...');
  });

  it('stops instead of sending while in progress', async () => {
    const el = await mount<PfPromptInput>('<pf-prompt-input in-progress></pf-prompt-input>', 'pf-prompt-input');
    const button = el.shadowRoot!.querySelector<HTMLButtonElement>('[data-name="prompt-send-button"]')!;
    expect(button.getAttribute('aria-label')).toBe('Stop');
    let stops = 0;
    el.addEventListener('pf-stop', () => stops++);
    button.click();
    expect(stops).toBe(1);
  });
});

describe('pf-prompt-thread', () => {
  it('shows the empty slot, then the messages, with the assistant name and typing', async () => {
    const el = await mount<PfPromptThread>('<pf-prompt-thread assistant-name="Guide"><p slot="empty">Ask me</p></pf-prompt-thread>', 'pf-prompt-thread');
    const root = el.shadowRoot!;
    expect(root.querySelector('slot[name="empty"]')).not.toBeNull();
    el.messages = [{ id: 'a', role: 'user', content: 'Hi' }, { id: 'b', role: 'assistant', content: 'Hello' }];
    el.loading = true;
    await el.updateComplete;
    const messages = root.querySelectorAll('pf-prompt-message');
    expect(messages).toHaveLength(3);
    expect(messages[1].getAttribute('name')).toBe('Guide');
    expect(messages[1].getAttribute('animation')).toBe('fade');
    expect(messages[2].hasAttribute('loading')).toBe(true);
  });

  it('animates only messages added after the history, and keeps votes', async () => {
    const el = await mount<PfPromptThread>('<pf-prompt-thread></pf-prompt-thread>', 'pf-prompt-thread');
    el.messages = [{ id: 'a', role: 'assistant', content: 'Old' }];
    await el.updateComplete;
    el.messages = [...el.messages, { id: 'b', role: 'assistant', content: 'New' }];
    await el.updateComplete;
    const [old, fresh] = Array.from(el.shadowRoot!.querySelectorAll<PfPromptMessage>('pf-prompt-message'));
    expect(old.getAttribute('animation')).toBe('fade');
    expect(fresh.getAttribute('animation')).toBe('words');
    fresh.dispatchEvent(new CustomEvent('pf-vote', { detail: { messageId: 'b', score: -1 }, bubbles: true, composed: true }));
    expect(el.messages[1].score).toBe(-1);
  });
});

describe('pf-prompt-container', () => {
  it('adds a sent message, holds sending until the answer starts, and streams it', async () => {
    const el = await mount<PfPromptContainer>('<pf-prompt-container></pf-prompt-container>', 'pf-prompt-container');
    const input = el.shadowRoot!.querySelector<PfPromptInput>('pf-prompt-input')!;
    const sent: unknown[] = [];
    el.addEventListener('pf-submit', (e) => sent.push((e as CustomEvent).detail));
    input.value = 'Question';
    input.send();
    await el.updateComplete;
    await Promise.resolve();
    expect(el.messages.map((m) => [m.role, m.content])).toEqual([['user', 'Question']]);
    expect(sent).toEqual([{ value: 'Question' }]);
    input.value = 'Too soon';
    input.send();
    expect(input.value).toBe('Too soon');
    expect(el.messages).toHaveLength(1);
    expect(await el.appendToLastMessage('x')).toBe(false);
    await el.addMessage('assistant', 'Ans');
    expect(await el.appendToLastMessage('wer')).toBe(true);
    expect(el.messages[1].content).toBe('Answer');
    input.send();
    await el.updateComplete;
    expect(el.messages).toHaveLength(3);
  });

  it('New thread clears the messages; edit puts the text back in the box', async () => {
    const el = await mount<PfPromptContainer>('<pf-prompt-container editable></pf-prompt-container>', 'pf-prompt-container');
    await el.addMessage('user', 'Draft');
    const input = el.shadowRoot!.querySelector<PfPromptInput>('pf-prompt-input')!;
    el.dispatchEvent(new CustomEvent('pf-edit', { detail: { messageId: el.messages[0].id, content: 'Draft' } }));
    expect(input.value).toBe('Draft');
    let cleared = 0;
    el.addEventListener('pf-new-thread', () => cleared++);
    el.shadowRoot!.querySelector<HTMLButtonElement>('[data-name="new-thread-button"]')!.click();
    await el.updateComplete;
    expect(el.messages).toEqual([]);
    expect(cleared).toBe(1);
  });
});
