import React from 'react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { act } from '@testing-library/react';
import '../../elements/components/pf-message';
import type { PfMessage } from '../../elements/components/pf-message';

afterEach(() => {
  document.body.replaceChildren();
});

const settle = (el: PfMessage) => act(async () => { await el.updateComplete; await el.updateComplete; });

const mount = async (markup: string) => {
  document.body.innerHTML = markup;
  const el = document.querySelector('pf-message') as PfMessage;
  await settle(el);
  return el;
};

describe('pf-message', () => {
  it('keeps the heading and text in the server HTML', () => {
    expect(renderToString(<pf-message type="info"><span slot="heading">New</span>Updated.</pf-message>)).toBe(
      '<pf-message type="info"><span slot="heading">New</span>Updated.</pf-message>',
    );
  });

  it('draws the type\'s icon, and none for the default type', async () => {
    const el = await mount('<pf-message type="success">Saved</pf-message>');
    expect(el.shadowRoot!.querySelector('[part="icon"] svg')).not.toBeNull();
    el.type = 'default';
    await settle(el);
    expect(el.shadowRoot!.querySelector('[part="icon"] svg')).toBeNull();
  });

  it('shows the heading row only when there is a title', async () => {
    const el = await mount('<pf-message>Text</pf-message>');
    const heading = () => el.shadowRoot!.querySelector('[part="heading"]')!;
    expect(heading().classList.contains('filled')).toBe(false);
    el.heading = 'Title';
    await settle(el);
    expect(heading().classList.contains('filled')).toBe(true);
    expect(heading().textContent).toContain('Title');
  });

  it('has a close button only when dismissible, which hides the tag', async () => {
    const el = await mount('<pf-message>Text</pf-message>');
    expect(el.shadowRoot!.querySelector('[part="close"]')).toBeNull();
    el.dismissible = true;
    await settle(el);
    const onClose = vi.fn();
    el.addEventListener('pf-close', onClose);
    const close = el.shadowRoot!.querySelector<HTMLButtonElement>('[part="close"]')!;
    expect(close.getAttribute('aria-label')).toBe('Dismiss message');
    close.click();
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(el.hidden).toBe(true);
  });

  it('stays when pf-close is cancelled', async () => {
    const el = await mount('<pf-message dismissible close-label="Close note">Text</pf-message>');
    el.addEventListener('pf-close', (e) => e.preventDefault());
    const close = el.shadowRoot!.querySelector<HTMLButtonElement>('[part="close"]')!;
    expect(close.getAttribute('aria-label')).toBe('Close note');
    close.click();
    expect(el.hidden).toBe(false);
  });

  it('content renders before the slotted text and follows the property', async () => {
    const el = await mount('<pf-message content="From script.">Slotted.</pf-message>');
    const content = el.shadowRoot!.querySelector('[part="content"]')!;
    expect(content.textContent).toBe('From script.');
    expect(content.compareDocumentPosition(el.shadowRoot!.querySelector('.body slot:not([name])')!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    el.content = '';
    await settle(el);
    expect(el.shadowRoot!.querySelector('[part="content"]')).toBeNull();
  });
});
