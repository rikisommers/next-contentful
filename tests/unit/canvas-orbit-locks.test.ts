import { describe, expect, it } from 'vitest';
import { ORBIT_CANVASES, shouldDisplayField } from '../../utils/theme-editor/field-visibility';
import { DEFAULT_THEME } from '../../utils/themes/config/default-theme';

const LOCKS = ['canvasOrbitLockRotate', 'canvasOrbitLockZoom', 'canvasOrbitLockPan'];

describe('orbit control locks', () => {
  it('default to unlocked', () => {
    for (const key of LOCKS) expect((DEFAULT_THEME.data as Record<string, unknown>)[key]).toBe(false);
  });

  it.each(ORBIT_CANVASES)('are offered for %s while orbit controls are on', (bg) => {
    for (const key of LOCKS) {
      expect(shouldDisplayField(key, { heroBackground: bg }), key).toBe(true);
      expect(shouldDisplayField(key, { heroBackground: bg, canvasOrbitControlsEnabled: false }), key).toBe(false);
    }
    expect(shouldDisplayField('canvasOrbitControlsEnabled', { heroBackground: bg })).toBe(true);
  });

  it('are not offered, nor the camera, for canvases with a fixed camera', () => {
    for (const bg of ['canvasGradient', 'canvasImage', 'cssgradient', 'none']) {
      for (const key of [...LOCKS, 'canvasOrbitControlsEnabled', 'canvasCameraFov']) {
        expect(shouldDisplayField(key, { heroBackground: bg }), `${bg} ${key}`).toBe(false);
      }
    }
  });
});
