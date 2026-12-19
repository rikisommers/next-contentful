/**
 * Opens the site's chat panel (the live chat, #172). The element loads on first use and is kept
 * on `body`, outside React's tree, so it stays open, with its conversation, across page changes.
 * Step 1b: a mock-up replaying saved answers, in development only.
 * @module lib/chat
 */
export const loadChat = () => import('../elements/site/pf-chat-panel');

export async function openChat(): Promise<void> {
  await loadChat();
  let panel = document.querySelector('pf-chat-panel');
  if (!panel) {
    panel = document.createElement('pf-chat-panel');
    document.body.append(panel);
  }
  panel.open = true;
}

export function toggleChat(): void {
  const panel = document.querySelector('pf-chat-panel');
  if (panel?.open) panel.open = false;
  else void openChat();
}
