import { afterEach, describe, expect, it } from 'vitest';
import '../../elements/components/pf-truncate';
import '../../elements/components/pf-title-subtitle';
import '../../elements/components/pf-badge-count';
import type { PfTitleSubtitle } from '../../elements/components/pf-title-subtitle';
import type { PfBadgeCount } from '../../elements/components/pf-badge-count';
import type { PfTruncate } from '../../elements/components/pf-truncate';

afterEach(() => document.body.replaceChildren());

const make = async <T extends HTMLElement>(markup: string, tag: string) => {
  document.body.innerHTML = markup;
  const el = document.querySelector(tag) as T & { updateComplete: Promise<unknown> };
  await el.updateComplete;
  return el;
};

describe('pf-truncate', () => {
  it('keeps its text in the light DOM, with start and end slots', async () => {
    const el = await make<PfTruncate>('<pf-truncate><span slot="start">*</span>Office access point</pf-truncate>', 'pf-truncate');
    expect(el.textContent).toContain('Office access point');
    expect([...el.shadowRoot!.querySelectorAll('slot')].map((s) => s.name)).toEqual(['start', '', 'end']);
  });
});

describe('pf-title-subtitle', () => {
  it('shows a title and a subtitle, and hides an empty subtitle', async () => {
    const el = await make<PfTitleSubtitle>('<pf-title-subtitle text="Atlas" subtitle="Project"></pf-title-subtitle>', 'pf-title-subtitle');
    const root = el.shadowRoot!;
    expect(root.querySelector('[part="title"]')!.textContent!.trim()).toBe('Atlas');
    expect(root.querySelector('[part="subtitle"]')!.hasAttribute('hidden')).toBe(false);
    el.subtitle = undefined;
    await el.updateComplete;
    expect(root.querySelector('[part="subtitle"]')!.hasAttribute('hidden')).toBe(true);
  });

  it('takes a slotted subtitle', async () => {
    const el = await make<PfTitleSubtitle>('<pf-title-subtitle>Atlas<span slot="subtitle">Project</span></pf-title-subtitle>', 'pf-title-subtitle');
    expect(el.shadowRoot!.querySelector('[part="subtitle"]')!.hasAttribute('hidden')).toBe(false);
  });

  it('with datetime, shows the time over the date in a time element', async () => {
    const el = await make<PfTitleSubtitle>('<pf-title-subtitle datetime="2026-03-04T05:06:07" locale="en-GB"></pf-title-subtitle>', 'pf-title-subtitle');
    const time = el.shadowRoot!.querySelector('time')!;
    expect(time.getAttribute('datetime')).toBe('2026-03-04T05:06:07');
    expect(el.shadowRoot!.querySelector('[part="title"]')!.textContent).toContain('05:06:07');
    expect(el.shadowRoot!.querySelector('[part="subtitle"]')!.textContent).toContain('2026');
  });
});

describe('pf-badge-count', () => {
  it('reads <data> counts, keeps their order and drops zeros', async () => {
    const el = await make<PfBadgeCount>(`<pf-badge-count label="Devices by health">
      <data value="12" data-type="success">12 healthy</data><data value="0" data-type="warning">0 warning</data><data value="3" data-type="error">3 critical</data>
    </pf-badge-count>`, 'pf-badge-count');
    const badges = [...el.shadowRoot!.querySelectorAll('pf-badge')];
    expect(badges.map((b) => b.getAttribute('aria-label'))).toEqual(['12 healthy', '3 critical']);
    expect(badges.map((b) => b.getAttribute('type'))).toEqual(['success', 'error']);
    expect(el.shadowRoot!.querySelector('[role="group"]')!.getAttribute('aria-label')).toBe('Devices by health');
    el.showZero = true;
    await el.updateComplete;
    expect(el.shadowRoot!.querySelectorAll('pf-badge')).toHaveLength(3);
  });

  it('takes segments from script', async () => {
    const el = await make<PfBadgeCount>('<pf-badge-count></pf-badge-count>', 'pf-badge-count');
    el.segments = [{ count: 5, label: 'open', type: 'info' }, { count: 2 }];
    await el.updateComplete;
    const badges = [...el.shadowRoot!.querySelectorAll('pf-badge')];
    expect(badges.map((b) => b.getAttribute('label'))).toEqual(['5', '2']);
    expect(badges[1].hasAttribute('aria-label')).toBe(false);
  });
});

describe('cell values for pf-table', () => {
  it('each element gives the text it shows and names its value property', async () => {
    await import('../../elements/components/pf-badge');
    document.body.innerHTML = `<pf-title-subtitle text="North" subtitle="Building A"></pf-title-subtitle>
      <pf-badge label="Online"></pf-badge>
      <pf-truncate full-text="Whole note">Whole</pf-truncate>
      <pf-badge-count><data value="12">12 healthy</data><data value="0">0 warning</data><data value="3">3</data></pf-badge-count>`;
    const [title, badge, cut, count] = [...document.body.children] as (HTMLElement & { textValue: string; updateComplete: Promise<unknown> })[];
    await Promise.all([title, badge, cut, count].map((el) => el.updateComplete));
    expect([title, badge, cut, count].map((el) => el.textValue)).toEqual(['North Building A', 'Online', 'Whole note', '12 healthy, 3']);
    const cellValue = (tag: string) => (customElements.get(tag) as unknown as { cellValue?: string }).cellValue;
    expect(['pf-title-subtitle', 'pf-badge', 'pf-badge-count'].map(cellValue)).toEqual(['text', 'label', 'segments']);
  });

  it('a moment reads as its date and time', async () => {
    const el = await make<PfTitleSubtitle>('<pf-title-subtitle datetime="2026-03-04T05:06:07" locale="en-GB"></pf-title-subtitle>', 'pf-title-subtitle');
    expect(el.textValue).toMatch(/2026.*05:06:07/);
  });
});
