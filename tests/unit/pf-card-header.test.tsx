import { afterEach, describe, expect, it } from 'vitest';
import '../../elements/components/pf-card';
import '../../elements/components/pf-header';
import { headingLevel } from '../../elements/components/heading';
import type { PfCard } from '../../elements/components/pf-card';
import type { PfHeader } from '../../elements/components/pf-header';

afterEach(() => document.body.replaceChildren());

describe('heading levels', () => {
  it('keeps valid levels and falls back otherwise', () => {
    expect(headingLevel('h2', 'h4')).toBe('h2');
    expect(headingLevel('h7', 'h4')).toBe('h4');
    expect(headingLevel(undefined, 'h1')).toBe('h1');
  });
});

describe('pf-card', () => {
  it('renders its title at title-size, as a link with href', async () => {
    document.body.innerHTML = '<pf-card card-title="T" title-size="h2" href="/x"></pf-card>';
    const card = document.querySelector<PfCard>('pf-card')!;
    await card.updateComplete;
    const h = card.shadowRoot!.querySelector('h2')!;
    expect(h.querySelector('a')!.getAttribute('href')).toBe('/x');
  });
});

describe('pf-header', () => {
  it('uses level over size for the tag', async () => {
    document.body.innerHTML = '<pf-header header-title="T" size="h1" level="h3"></pf-header>';
    const header = document.querySelector<PfHeader>('pf-header')!;
    await header.updateComplete;
    expect(header.shadowRoot!.querySelector('h3')!.textContent).toContain('T');
    expect(header.shadowRoot!.querySelector('h1')).toBeNull();
  });
});
