import { describe, expect, it } from 'vitest';
import { shouldDisplayField } from '../../utils/theme-editor/field-visibility';
import { getContrastPair, getContrastLabel } from '../../utils/theme-editor/contrast';

describe('theme editor field visibility', () => {
  it('shows the gradient angle only for linear and conic CSS gradients', () => {
    const angle = 'heroCssGradientAngle';
    expect(shouldDisplayField(angle, { heroBackground: 'cssgradient', heroCssGradient: 'linear' })).toBe(true);
    expect(shouldDisplayField(angle, { heroBackground: 'cssgradient', heroCssGradient: 'radial' })).toBe(false);
    expect(shouldDisplayField(angle, { heroBackground: 'image', heroCssGradient: 'linear' })).toBe(false);
  });

  it('hides span controls shown inline with position controls', () => {
    expect(shouldDisplayField('heroBgColSpanMd', {})).toBe(false);
    expect(shouldDisplayField('heroTextRowSpanLg', {})).toBe(false);
  });

  it('shows unknown fields', () => {
    expect(shouldDisplayField('textColor', {})).toBe(true);
  });
});

describe('theme editor contrast pairs', () => {
  const theme = { data: { textColor: '#111111', backgroundColor: '#ffffff' } };
  it('pairs text with its background and back', () => {
    expect(getContrastPair('textColor', theme)).toBe('#ffffff');
    expect(getContrastPair('backgroundColor', theme)).toBe('#111111');
    expect(getContrastPair('navBg', theme)).toBeNull();
    expect(getContrastLabel('textColor')).toBe('text on background');
  });
});
