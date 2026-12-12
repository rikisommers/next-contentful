import { describe, expect, it } from 'vitest';
import { colorThemes } from '../../utils/themes/colors';

describe('colorThemes', () => {
  it('every palette is keyed by its own name', () => {
    for (const [name, palette] of Object.entries(colorThemes)) {
      if (palette.key) expect(palette.key).toBe(name);
    }
  });

  it('palette names are unique across groups', async () => {
    const groups = await Promise.all(
      ['core', 'retro-computers', 'custom', 'consoles', 'cars', 'anime', 'pixel-art', 'moods', 'named', 'print'].map(
        (g) => import(`../../utils/themes/colors/${g}.ts`)
      )
    );
    const names = groups.flatMap((m) => Object.values(m).flatMap((p) => Object.keys(p as object)));
    expect(names.length).toBe(Object.keys(colorThemes).length);
  });
});
