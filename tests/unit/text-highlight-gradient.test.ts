import { describe, expect, it } from 'vitest';
import { getThemeCssVars } from '../../utils/styleUtils';
import { shouldDisplayField } from '../../utils/theme-editor/field-visibility';

describe('gradient text highlight', () => {
  it('defaults to the theme accents at 90 degrees', () => {
    const vars = getThemeCssVars({ name: 'x', data: {} });
    expect(vars['--text-highlight-grad-start']).toBe('var(--accent-pri)');
    expect(vars['--text-highlight-grad-end']).toBe('var(--text-accent)');
    expect(vars['--text-highlight-grad-angle']).toBe('90deg');
  });

  it('uses the chosen colours and angle', () => {
    const vars = getThemeCssVars({ name: 'x', data: { textHighlightGradientStart: '#ff0080', textHighlightGradientEnd: '#7928CA', textHighlightGradientAngle: 135 } });
    expect(vars['--text-highlight-grad-start']).toBe('#ff0080');
    expect(vars['--text-highlight-grad-end']).toBe('#7928CA');
    expect(vars['--text-highlight-grad-angle']).toBe('135deg');
  });

  it('ignores values that are not hex colours', () => {
    const vars = getThemeCssVars({ name: 'x', data: { textHighlightGradientStart: 'red;}</style>' } });
    expect(vars['--text-highlight-grad-start']).toBe('var(--accent-pri)');
  });

  it('shows its editor controls only for the gradient highlight', () => {
    expect(shouldDisplayField('textHighlightGradientStart', { textHighlight: 'gradient' })).toBe(true);
    expect(shouldDisplayField('textHighlightGradientAngle', { textHighlight: 'text' })).toBe(false);
  });
});
