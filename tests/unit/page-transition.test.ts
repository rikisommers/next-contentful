import { describe, it, expect } from 'vitest';
import { pageTransitionClass } from '../../components/transition/page-transition';
import { pageTransitionThemes } from '../../utils/themes/config/options';

describe('pageTransitionClass', () => {
  it('maps the theme values to view transition classes', () => {
    expect(pageTransitionClass('fade')).toBe('page-fade');
    expect(pageTransitionClass('wipe')).toBe('page-wipe');
    expect(pageTransitionClass('tilt')).toBe('page-tilt');
    expect(pageTransitionClass('tilt and wipe')).toBe('page-tiltandwipe');
    expect(pageTransitionClass('tiltandwipe')).toBe('page-tiltandwipe');
  });

  it('turns none, removed and missing values off', () => {
    for (const value of ['none', 'carousel', 'pixel', 'onto', '', undefined, null]) {
      expect(pageTransitionClass(value)).toBe('none');
    }
  });

  it('has a class for every option the theme editor offers', () => {
    for (const value of Object.values(pageTransitionThemes)) {
      if (value !== 'none') expect(pageTransitionClass(value)).not.toBe('none');
    }
  });
});
