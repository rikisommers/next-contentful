import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';

vi.mock('../../components/context/toastContext', () => ({
  useToast: () => ({ showSuccess: vi.fn(), showError: vi.fn() }),
}));

import PostBody from '../../components/post/post-body';
import { PAGE_TYPES, PATTERNS, getPattern, pageTypeBlocks, placeholderMedia } from '../../lib/blocks/patterns';
import { blocksToDoc } from '../../lib/article-content';

describe('patterns', () => {
  it('have unique ids and at least one block each', () => {
    const ids = PATTERNS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const p of PATTERNS) expect(p.blocks.length, p.id).toBeGreaterThan(0);
  });

  it('render without errors and without an h1 when nested', () => {
    for (const p of PATTERNS) {
      const { container, unmount } = render(<PostBody blocks={p.blocks} firstHeading="h2" />);
      expect(container.querySelectorAll('section').length, p.id).toBe(p.blocks.length);
      expect(container.querySelector('h1'), p.id).toBeNull();
      unmount();
    }
  });

  it('feed into the plain-text document like CMS blocks do', () => {
    expect(blocksToDoc(getPattern('results')!.blocks).some((n) => n.type === 'list')).toBe(true);
  });
});

describe('page types', () => {
  it('use only patterns that exist, starting case studies with the opener', () => {
    for (const t of PAGE_TYPES) {
      for (const id of t.sections) expect(getPattern(id), `${t.id} → ${id}`).toBeDefined();
      if (t.id.endsWith('case-study') || t.id === 'blog-post') expect(t.sections[0]).toBe('opener');
    }
  });

  it('flatten their patterns in order', () => {
    const blog = PAGE_TYPES.find((t) => t.id === 'blog-post')!;
    expect(pageTypeBlocks(blog)).toEqual(blog.sections.flatMap((id) => getPattern(id)!.blocks));
  });
});

describe('placeholderMedia', () => {
  it('is an SVG data URL whose alt text names what to capture', () => {
    const m = placeholderMedia('Before <b>', 800, 600);
    expect(m).toMatchObject({ description: 'Before <b>', width: 800, height: 600, contentType: 'image/svg+xml' });
    expect(decodeURIComponent(m.url)).toContain('>Before b</text>');
  });
});
