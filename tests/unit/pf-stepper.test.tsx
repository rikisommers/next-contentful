import React from 'react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import '../../elements/components/pf-stepper';
import type { PfStep, PfStepper } from '../../elements/components/pf-stepper';

afterEach(() => document.body.replaceChildren());

const STEPS = `
  <pf-step value="cart" label="Cart" active>Your cart</pf-step>
  <pf-step value="details" label="Details" description="Name and address">Your details</pf-step>
  <pf-step value="extras" label="Extras" optional>Gift wrap</pf-step>
  <pf-step value="pay" label="Payment">Pay</pf-step>`;

const mount = async (attrs = '') => {
  document.body.innerHTML = `<pf-stepper label="Checkout" ${attrs}>${STEPS}</pf-stepper>`;
  const el = document.querySelector('pf-stepper') as PfStepper;
  await el.updateComplete;
  await el.updateComplete;
  const root = el.shadowRoot!;
  const items = () => [...root.querySelectorAll<HTMLElement>('li')];
  const buttons = () => [...root.querySelectorAll<HTMLButtonElement>('li .step')];
  const states = () => items().map((li) => li.dataset.state);
  const control = (name: string) => [...root.querySelectorAll<HTMLButtonElement>('.controls button')].find((b) => b.textContent!.trim() === name)!;
  const shown = () => [...el.querySelectorAll('pf-step')].filter((s) => s.active).map((s) => s.textContent);
  const settle = async () => {
    await el.updateComplete;
    for (const s of el.querySelectorAll('pf-step')) await (s as PfStep).updateComplete;
    await el.updateComplete;
  };
  return { el, root, items, buttons, states, control, shown, settle };
};

describe('pf-stepper', () => {
  it('keeps its steps in the server HTML', () => {
    expect(renderToString(<pf-stepper label="Checkout"><pf-step label="Cart" active>Cart</pf-step></pf-stepper>)).toBe(
      '<pf-stepper label="Checkout"><pf-step label="Cart" active="">Cart</pf-step></pf-stepper>',
    );
  });

  it('lists the steps, marks the current one and shows its content', async () => {
    const { el, root, buttons, states, shown } = await mount();
    expect(root.querySelector('ol')!.getAttribute('aria-label')).toBe('Checkout');
    expect(buttons().map((b) => b.querySelector('.name')!.textContent!.replace(/\s*\(.*\)$/, ''))).toEqual(['Cart', 'Details', 'Extras', 'Payment']);
    expect(states()).toEqual(['current', 'upcoming', 'upcoming', 'upcoming']);
    expect(buttons()[0].getAttribute('aria-current')).toBe('step');
    expect(buttons()[2].textContent).toContain('(optional)');
    expect(buttons()[1].querySelector('.description')!.textContent).toBe('Name and address');
    expect(shown()).toEqual(['Your cart']);
    expect(el.current!.value).toBe('cart');
    expect(root.querySelector('.panel')!.getAttribute('aria-label')).toBe('Step 1 of 4: Cart');
  });

  it('moves with Next and Back, completing steps and announcing them', async () => {
    const { el, root, states, control, shown, settle } = await mount('controls');
    expect(control('Back').disabled).toBe(true);
    control('Next').click();
    await settle();
    expect(states()).toEqual(['complete', 'current', 'upcoming', 'upcoming']);
    expect(shown()).toEqual(['Your details']);
    expect(el.value).toBe('details');
    expect(root.querySelector('[role="status"]')!.textContent).toBe('Step 2 of 4: Details');
    control('Back').click();
    await settle();
    expect(el.value).toBe('cart');
    expect(states()[0]).toBe('current');
    expect(root.querySelector('[role="status"]')!.textContent).toBe('Step 1 of 4: Cart, complete');
  });

  it('only opens steps in order when linear, letting optional ones be skipped', async () => {
    const { el, buttons, settle } = await mount('linear');
    expect(buttons().map((b) => b.disabled)).toEqual([false, true, true, true]);
    el.next();
    await settle();
    expect(buttons().map((b) => b.disabled)).toEqual([false, false, true, true]);
    el.next();
    await settle();
    // Extras is optional: Payment opens once Details is complete.
    expect(buttons().map((b) => b.disabled)).toEqual([false, false, false, false]);
    buttons()[0].click();
    await settle();
    expect(el.value).toBe('cart');
  });

  it('lets any step be chosen when not linear', async () => {
    const { el, buttons, settle } = await mount();
    buttons()[3].click();
    await settle();
    expect(el.value).toBe('pay');
  });

  it('fires a cancelable pf-change, so a page can keep the person on a step', async () => {
    const { el, states, settle } = await mount();
    const onChange = vi.fn((e: Event) => e.preventDefault());
    el.addEventListener('pf-change', onChange);
    expect(el.next()).toBe(false);
    await settle();
    expect(onChange.mock.calls[0][0]).toMatchObject({ detail: { value: 'details', previous: 'cart' } });
    expect(el.value).not.toBe('details');
    // Next didn't happen: the step isn't left complete.
    expect(states()[0]).toBe('current');
    expect(el.completed).toEqual([]);
  });

  it('shows errors on a step', async () => {
    const { el, states, buttons, settle } = await mount();
    (el.querySelector('pf-step[value="details"]') as unknown as { invalid: boolean }).invalid = true;
    await settle();
    expect(states()[1]).toBe('invalid');
    expect(buttons()[1].textContent).toContain('(has errors)');
  });

  it('finishes once every required step is complete, else goes to the missing one', async () => {
    const { el, control, settle } = await mount('controls');
    const onFinish = vi.fn();
    el.addEventListener('pf-finish', (e) => onFinish((e as CustomEvent).detail));
    el.goTo('pay');
    await settle();
    control('Finish').click();
    await settle();
    expect(onFinish).not.toHaveBeenCalled();
    expect(el.value).toBe('cart');
    el.next();
    el.next();
    el.next();
    await settle();
    expect(el.value).toBe('pay');
    control('Finish').click();
    await settle();
    expect(onFinish).toHaveBeenCalledWith({ values: ['cart', 'details', 'extras', 'pay'] });
    el.reset();
    await settle();
    expect(el.completed).toEqual([]);
    expect(el.value).toBe('cart');
  });

  it('starts on the first step not complete when none is active', async () => {
    document.body.innerHTML = `<pf-stepper><pf-step label="A" complete></pf-step><pf-step label="B"></pf-step></pf-stepper>`;
    const el = document.querySelector('pf-stepper') as PfStepper;
    await el.updateComplete;
    await el.updateComplete;
    expect(el.current!.label).toBe('B');
    expect(el.shadowRoot!.querySelector('li')!.dataset.state).toBe('complete');
  });
});

describe('pf-stepper, more', () => {
  it('success and skipped steps have their own marks and count as done for linear and Finish', async () => {
    const { el, states, buttons, settle } = await mount('linear controls');
    const steps = [...el.querySelectorAll<PfStep>('pf-step')];
    steps[0].success = true;
    steps[1].skipped = true;
    steps[2].complete = true;
    el.value = 'pay';
    await settle();
    expect(states()).toEqual(['success', 'skipped', 'complete', 'current']);
    expect(buttons()[0].textContent).toContain('succeeded');
    expect(buttons()[1].textContent).toContain('skipped');
    expect(el.isComplete).toBe(false);
    const finished = vi.fn();
    el.addEventListener('pf-finish', finished);
    expect(el.finish()).toBe(true);
    expect(el.isComplete).toBe(true);
    expect(finished.mock.calls[0][0].detail.values).toEqual(['cart', 'extras', 'pay']);
  });

  it('pf-change says how the person moved: next, back or a step in the list', async () => {
    const { el, buttons, control, settle } = await mount('controls');
    const via: string[] = [];
    el.addEventListener('pf-change', (e) => via.push((e as CustomEvent).detail.via));
    control('Next').click();
    await settle();
    control('Back').click();
    await settle();
    buttons()[3].click();
    await settle();
    expect(via).toEqual(['next', 'back', 'step']);
  });

  it('next-disabled disables Next and Finish', async () => {
    const { el, control, settle } = await mount('controls next-disabled');
    expect(control('Next').disabled).toBe(true);
    el.value = 'pay';
    await settle();
    expect(control('Finish').disabled).toBe(true);
    el.nextDisabled = false;
    await settle();
    expect(control('Finish').disabled).toBe(false);
  });

  it('takes its steps as data: the list without content, values by position unless given', async () => {
    document.body.innerHTML = '<pf-stepper label="Setup" controls></pf-stepper>';
    const el = document.querySelector('pf-stepper') as PfStepper;
    el.items = [
      { label: 'Account', success: true },
      { label: 'Network', description: 'Wi-Fi or cable' },
      { value: 'done', label: 'Done' },
    ];
    await el.updateComplete;
    await el.updateComplete;
    const root = el.shadowRoot!;
    expect([...root.querySelectorAll('li')].map((li) => li.dataset.state)).toEqual(['success', 'current', 'upcoming']);
    expect(root.querySelector<HTMLElement>('.panel')!.hidden).toBe(true);
    expect(root.querySelector('li:nth-child(2) .description')!.textContent).toBe('Wi-Fi or cable');
    [...root.querySelectorAll<HTMLButtonElement>('.controls button')].find((b) => b.textContent!.trim() === 'Next')!.click();
    await el.updateComplete;
    expect(el.value).toBe('done');
    expect([...root.querySelectorAll('li')].map((li) => li.dataset.state)).toEqual(['success', 'complete', 'current']);
  });
});

