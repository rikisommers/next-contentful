import { afterEach, describe, expect, it } from 'vitest';
import '../../elements/components/pf-avatar';
import '../../elements/components/pf-badge';
import '../../elements/components/pf-control-group';
import { squaredCorners } from '../../elements/components/pf-control-group';
import type { PfAvatar } from '../../elements/components/pf-avatar';
import type { PfBadge } from '../../elements/components/pf-badge';
import type { PfControlGroup } from '../../elements/components/pf-control-group';

afterEach(() => document.body.replaceChildren());

describe('squaredCorners', () => {
  it('squares only the touching corners', () => {
    expect(squaredCorners(0, 1, 'horizontal')).toEqual([]);
    expect(squaredCorners(0, 3, 'horizontal')).toEqual(['--pf-group-se', '--pf-group-ee']);
    expect(squaredCorners(1, 3, 'horizontal')).toHaveLength(4);
    expect(squaredCorners(2, 3, 'horizontal')).toEqual(['--pf-group-ss', '--pf-group-es']);
    expect(squaredCorners(0, 2, 'vertical')).toEqual(['--pf-group-es', '--pf-group-ee']);
    expect(squaredCorners(1, 2, 'vertical')).toEqual(['--pf-group-ss', '--pf-group-se']);
  });
});

describe('pf-control-group', () => {
  it('sets the corner variables on its children and names itself', async () => {
    document.body.innerHTML = '<pf-control-group label="Tools"><button>A</button><button>B</button></pf-control-group>';
    const group = document.querySelector<PfControlGroup>('pf-control-group')!;
    await group.updateComplete;
    const [a, b] = Array.from(group.querySelectorAll('button'));
    expect(a.style.getPropertyValue('--pf-group-se')).toBe('0');
    expect(a.style.getPropertyValue('--pf-group-ss')).toBe('');
    expect(b.style.getPropertyValue('--pf-group-ss')).toBe('0');
    expect(group.getAttribute('role')).toBe('group');
    expect(group.getAttribute('aria-label')).toBe('Tools');
  });
});

describe('pf-badge', () => {
  it('defaults to a small, low-impact default badge', async () => {
    document.body.innerHTML = '<pf-badge label="New"></pf-badge>';
    const badge = document.querySelector<PfBadge>('pf-badge')!;
    await badge.updateComplete;
    expect([badge.type, badge.impact, badge.size]).toEqual(['default', 'low', 'sm']);
    expect(badge.shadowRoot!.querySelector('[data-name="badge-label"]')!.textContent).toBe('New');
  });
});

describe('pf-avatar', () => {
  it('is an image only when alt names it', async () => {
    document.body.innerHTML = '<pf-avatar initials="AL"></pf-avatar>';
    const avatar = document.querySelector<PfAvatar>('pf-avatar')!;
    await avatar.updateComplete;
    expect(avatar.hasAttribute('role')).toBe(false);
    avatar.alt = 'Ana Lima';
    await avatar.updateComplete;
    expect(avatar.getAttribute('role')).toBe('img');
    expect(avatar.getAttribute('aria-label')).toBe('Ana Lima');
    avatar.alt = undefined;
    await avatar.updateComplete;
    expect(avatar.hasAttribute('role')).toBe(false);
  });
});
