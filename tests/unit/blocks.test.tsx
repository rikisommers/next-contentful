import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

const showSuccess = vi.fn();
const showError = vi.fn();

vi.mock('../../components/context/toastContext', () => ({
  useToast: () => ({ showSuccess, showError }),
}));

import BlockCode from '../../components/blocks/block-code';
import BlockList from '../../components/blocks/block-list';
import { BlockTags } from '../../components/blocks/block-tags';

describe('BlockCode', () => {
  beforeEach(() => {
    showSuccess.mockReset();
    showError.mockReset();
  });

  it('copies the code and confirms with a toast', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });

    render(<BlockCode data={{ title: 'Example', code: 'const a = 1;' }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Copy' }));

    await waitFor(() => expect(showSuccess).toHaveBeenCalledWith('Code copied to clipboard!'));
    expect(writeText).toHaveBeenCalledWith('const a = 1;');
  });

  it('embeds the given URL, not a literal placeholder', () => {
    const { container } = render(<BlockCode data={{ title: 'Pen', embedurl: 'about:blank?embed=1' }} />);
    expect(container.querySelector('iframe')?.getAttribute('src')).toBe('about:blank?embed=1');
  });
});

describe('BlockList', () => {
  it('renders a results list without debug output', () => {
    render(
      <BlockList
        data={{
          title: 'What changed',
          type: ['results'],
          itemsCollection: { items: [{ title: 'Faster', content: 'Builds take half the time.' }] },
        }}
      />,
    );
    expect(screen.getByRole('heading', { name: 'What changed' })).toBeTruthy();
    expect(screen.getByText('Builds take half the time.')).toBeTruthy();
  });
});

describe('BlockTags', () => {
  it('adds an "All" option and reports the clicked tag', () => {
    const onClick = vi.fn();
    render(<BlockTags data={['Design', null, 'Code']} selected="Design" handleTagClick={onClick} />);

    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['All', 'Design', 'Code']);
    fireEvent.click(screen.getByRole('button', { name: 'Code' }));
    expect(onClick).toHaveBeenCalledWith('Code');
  });
});
