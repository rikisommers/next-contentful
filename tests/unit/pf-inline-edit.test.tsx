import { afterEach, describe, expect, it } from 'vitest';
import '../../elements/components/pf-inline-edit';
import type { PfInlineEdit } from '../../elements/components/pf-inline-edit';

afterEach(() => document.body.replaceChildren());

const mount = async (attrs = '', text = 'Atlas') => {
  document.body.innerHTML = `<pf-inline-edit label="Name" ${attrs}>${text}</pf-inline-edit>`;
  const el = document.querySelector('pf-inline-edit') as PfInlineEdit;
  await el.updateComplete;
  const root = el.shadowRoot!;
  const input = () => root.querySelector('input');
  const type = async (value: string) => {
    input()!.value = value;
    input()!.dispatchEvent(new Event('input'));
    await el.updateComplete;
  };
  const key = async (k: string) => {
    input()!.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
    await el.updateComplete;
    await el.updateComplete;
  };
  return { el, root, input, type, key };
};

describe('pf-inline-edit', () => {
  it('shows its text with an Edit button named after the label', async () => {
    const { root } = await mount();
    expect(root.querySelector('slot')).not.toBeNull();
    expect(root.querySelector('.edit')!.getAttribute('aria-label')).toBe('Edit Name');
  });

  it('saves with Enter, firing pf-change, and shows the new value', async () => {
    const { el, root, input, type, key } = await mount();
    const changes: unknown[] = [];
    el.addEventListener('pf-change', (e) => changes.push((e as CustomEvent).detail));
    root.querySelector<HTMLButtonElement>('.edit')!.click();
    await el.updateComplete;
    expect(input()!.value).toBe('Atlas');
    expect(input()!.getAttribute('aria-label')).toBe('Name');
    await type('Atlas 2');
    await key('Enter');
    expect(changes).toEqual([{ value: 'Atlas 2', previous: 'Atlas' }]);
    expect(input()).toBeNull();
    expect(root.querySelector('.text')!.textContent).toBe('Atlas 2');
    expect(root.querySelector('[role="status"]')!.textContent).toBe('Saved');
  });

  it('cancels with Esc, and the page can refuse a value', async () => {
    const { el, root, type, key } = await mount();
    await el.edit();
    await type('Nope');
    await key('Escape');
    expect(el.value).toBeUndefined();
    el.addEventListener('pf-change', (e) => e.preventDefault());
    await el.edit();
    await type('Refused');
    await key('Enter');
    expect(el.value).toBeUndefined();
    expect(root.querySelector('[role="status"]')!.textContent).toBe('Not saved');
  });

  it('keeps editing with a message while the value is invalid', async () => {
    const { el, root, input, type, key } = await mount('required maxlength="10"');
    el.validator = (value) => (/\d/.test(value) ? 'No digits' : true);
    await el.edit();
    expect(input()!.maxLength).toBe(10);
    await type('');
    await key('Enter');
    expect(root.querySelector('.error')!.textContent).toBe('Enter a value');
    expect(input()!.getAttribute('aria-invalid')).toBe('true');
    await type('Atlas9');
    await key('Enter');
    expect(root.querySelector('.error')!.textContent).toBe('No digits');
    await type('Atlas');
    expect(root.querySelector('.error')).toBeNull();
  });

  it('has no Edit button when read-only', async () => {
    const { el, root } = await mount('readonly');
    expect(root.querySelector('.edit')).toBeNull();
    await el.edit();
    expect(root.querySelector('input')).toBeNull();
  });
});
