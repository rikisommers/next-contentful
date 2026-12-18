import { expect, test, type Page } from '@playwright/test';
import { events, lastEvent, open } from './e2e';

const chat = (page: Page) => page.locator('#chat');
const box = (page: Page) => chat(page).getByRole('textbox', { name: 'Type your message here...' });

test.describe('pf-prompt-container', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-prompt-container'));

  test('Enter sends: the message joins the thread and pf-submit fires once', async ({ page }) => {
    await expect(chat(page).getByText('Ask about the components.')).toBeVisible();
    await box(page).fill('  How do cards link? ');
    await box(page).press('Enter');
    await expect(chat(page).getByRole('log', { name: 'Conversation' })).toContainText('How do cards link?');
    await expect(box(page)).toHaveValue('');
    await expect(box(page)).toBeFocused();
    expect((await events(page, 'pf-submit')).filter((e) => e.target === 'chat').at(-1)!.detail).toEqual({ value: 'How do cards link?' });
  });

  test('a send is held until the answer starts, keeping its text', async ({ page }) => {
    await box(page).fill('First');
    await box(page).press('Enter');
    await box(page).fill('Second');
    await box(page).press('Enter');
    await expect(box(page)).toHaveValue('Second');
    await chat(page).evaluate((el) => (el as unknown as { addMessage: (r: string, c: string) => Promise<void> }).addMessage('assistant', 'A **bold** answer'));
    await expect(chat(page).locator('strong')).toHaveText('bold');
    await box(page).press('Enter');
    await expect(chat(page).getByRole('log')).toContainText('Second');
  });

  test('while loading the assistant types and the button stops', async ({ page }) => {
    await box(page).fill('Hi');
    await box(page).press('Enter');
    await chat(page).evaluate((el) => ((el as unknown as { loading: boolean }).loading = true));
    await expect(chat(page).getByRole('status', { name: 'Guide is typing' })).toBeVisible();
    await chat(page).getByRole('button', { name: 'Stop' }).click();
    await lastEvent(page, 'pf-stop');
  });

  test('votes toggle, copy confirms, and edit puts the text back in the box', async ({ page }) => {
    await chat(page).evaluate((el) => {
      (el as unknown as { messages: unknown[] }).messages = [
        { id: 'u1', role: 'user', content: 'Draft question' },
        { id: 'a1', role: 'assistant', content: 'An answer' },
      ];
    });
    const helpful = chat(page).getByRole('button', { name: 'Helpful', exact: true });
    await helpful.click();
    await expect(helpful).toHaveAttribute('aria-pressed', 'true');
    expect((await lastEvent(page, 'pf-vote')).detail).toEqual({ messageId: 'a1', score: 1 });
    await helpful.click();
    await expect(helpful).toHaveAttribute('aria-pressed', 'false');
    await chat(page).getByRole('button', { name: 'Copy' }).click();
    expect((await lastEvent(page, 'pf-copy')).detail).toEqual({ messageId: 'a1', content: 'An answer' });
    await expect(chat(page).getByRole('button', { name: 'Copied' })).toBeVisible();
    await chat(page).getByRole('button', { name: 'Edit' }).click();
    await expect(box(page)).toHaveValue('Draft question');
    await expect(box(page)).toBeFocused();
  });

  test('New thread clears the conversation', async ({ page }) => {
    await box(page).fill('Hi');
    await box(page).press('Enter');
    await chat(page).getByRole('button', { name: 'New thread' }).click();
    await expect(chat(page).getByRole('log')).toHaveCount(0);
    await expect(chat(page).getByText('Ask about the components.')).toBeVisible();
    await lastEvent(page, 'pf-new-thread');
  });
});

test.describe('pf-prompt-input', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-prompt-container'));

  test('Shift+Enter adds a line; the box grows up to max-height', async ({ page }) => {
    const note = page.getByRole('textbox', { name: 'Note' });
    const height = () => note.evaluate((el) => el.getBoundingClientRect().height);
    const start = await height();
    await note.fill('one');
    await note.press('Shift+Enter');
    await note.pressSequentially('two');
    await expect(note).toHaveValue('one\ntwo');
    expect(await height()).toBeGreaterThan(start);
    await note.fill(Array.from({ length: 12 }, (_, i) => `line ${i}`).join('\n'));
    await expect.poll(height).toBeLessThanOrEqual(120);
  });

  test('over max-length it says so and will not send', async ({ page }) => {
    const note = page.getByRole('textbox', { name: 'Note' });
    await note.fill('This note is far longer than thirty characters');
    await expect(note).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#box').getByText('The message is too long')).toBeVisible();
    await expect(page.locator('#box').getByRole('button', { name: 'Send' })).toBeDisabled();
    await note.press('Enter');
    expect((await events(page, 'pf-submit')).filter((e) => e.target === 'box')).toHaveLength(0);
  });
});

test.describe('pf-prompt-message', () => {
  test.beforeEach(async ({ page }) => open(page, 'pf-prompt-container'));

  test('streamed content is revealed word by word to the whole text, as Markdown', async ({ page }) => {
    const message = page.locator('#streamed');
    await message.evaluate((el) => ((el as unknown as { content: string }).content = 'Use **cards**'));
    await message.evaluate((el) => ((el as unknown as { content: string }).content = 'Use **cards** and `links`.'));
    await expect(message.locator('strong')).toHaveText('cards');
    await expect(message.locator('code')).toHaveText('links');
    await expect(message).toContainText('Use cards and links.');
  });

  test('a message-<id> slot puts the page’s own content inside that message, before its text', async ({ page }) => {
    await chat(page).evaluate((el) => {
      (el as unknown as { messages: unknown[] }).messages = [
        { id: 'q1', role: 'user', content: 'Show me tiles' },
        { id: 'a1', role: 'assistant', content: '' },
        { id: 'a2', role: 'assistant', content: 'And some text.' },
      ];
      const rich = document.createElement('section');
      rich.slot = 'message-a1';
      rich.setAttribute('aria-label', 'Rich answer');
      rich.textContent = 'Tiles go here.';
      const second = document.createElement('p');
      second.slot = 'message-a2';
      second.textContent = 'Before the text.';
      el.append(rich, second);
    });
    const messages = chat(page).locator('pf-prompt-message');
    // The content stays the page's (a child of the container) and shows inside the message.
    const rich = page.getByRole('region', { name: 'Rich answer' });
    await expect(rich).toHaveText('Tiles go here.');
    const inner = (await rich.boundingBox())!;
    const outer = (await messages.nth(1).boundingBox())!;
    expect(inner.y).toBeGreaterThanOrEqual(outer.y);
    expect(inner.y + inner.height).toBeLessThanOrEqual(outer.y + outer.height + 1);
    // An answer with no text has nothing to copy; one with text keeps its button.
    await expect(messages.nth(1).getByRole('button', { name: 'Copy' })).toHaveCount(0);
    await expect(messages.nth(2).getByRole('button', { name: 'Copy' })).toBeVisible();
    await expect(messages.nth(2)).toContainText('And some text.');
    const before = await page.getByText('Before the text.').boundingBox();
    const text = await messages.nth(2).getByText('And some text.').boundingBox();
    expect(before!.y).toBeLessThan(text!.y);
  });
});
