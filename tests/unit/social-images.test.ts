import { describe, expect, it } from 'vitest';
import { SOCIAL_FORMATS, croppedImageUrl, isCroppable, isTooSmall, socialImage } from '../../lib/social-images';
import { ogImageUrl } from '../../lib/site';

const big = { url: '//images.ctfassets.net/s/a/b/photo.jpg', contentType: 'image/jpeg', width: 4000, height: 3000, description: 'Alt' };

describe('croppedImageUrl', () => {
  it('asks the Images API for the exact size, a fill crop around the focus area, as JPEG', () => {
    const url = new URL(croppedImageUrl(big, 'instagramPortrait', 'faces')!);
    expect(url.origin + url.pathname).toBe('https://images.ctfassets.net/s/a/b/photo.jpg');
    expect(Object.fromEntries(url.searchParams)).toEqual({ w: '1080', h: '1350', fit: 'fill', f: 'faces', fm: 'jpg', q: '85' });
  });

  it('replaces any query already on the asset URL and defaults to the centre', () => {
    const url = new URL(croppedImageUrl({ ...big, url: 'https://images.eu.ctfassets.net/x.png?w=10' }, 'linkCard')!);
    expect(url.searchParams.get('w')).toBe('1200');
    expect(url.searchParams.get('f')).toBe('center');
  });

  it('skips what the Images API cannot crop', () => {
    expect(isCroppable({ url: '//videos.ctfassets.net/v.mp4', contentType: 'video/mp4' })).toBe(false);
    expect(isCroppable({ ...big, contentType: 'image/svg+xml' })).toBe(false);
    expect(isCroppable({ url: 'https://example.com/a.jpg' })).toBe(false);
    expect(croppedImageUrl(null, 'linkCard')).toBeUndefined();
  });
});

describe('isTooSmall', () => {
  it('is true when the crop would have to scale the source up', () => {
    expect(isTooSmall({ width: 260, height: 280 }, SOCIAL_FORMATS.linkCard)).toBe(true);
    // 1600x900 covers 1200x630 but not 1080x1920 (needs 1920 tall).
    expect(isTooSmall({ width: 1600, height: 900 }, SOCIAL_FORMATS.linkCard)).toBe(false);
    expect(isTooSmall({ width: 1600, height: 900 }, SOCIAL_FORMATS.vertical)).toBe(true);
    expect(isTooSmall({}, SOCIAL_FORMATS.vertical)).toBe(false);
  });
});

describe('socialImage', () => {
  it('crops a large enough image', () => {
    expect(socialImage('youtubeThumbnail', { asset: big })).toMatchObject({ source: 'crop', width: 1280, height: 720 });
  });

  it('falls back to a text card at the same size when the image is missing or too small', () => {
    const small = socialImage('vertical', { asset: { ...big, width: 800, height: 600 }, title: 'T', name: 'N' });
    expect(small).toMatchObject({ source: 'card', width: 1080, height: 1920 });
    expect(new URL(small.url).searchParams.get('format')).toBe('vertical');
    expect(socialImage('linkCard', { title: 'T' }).url).toBe(ogImageUrl('T'));
  });
});

describe('ogImageUrl', () => {
  it('leaves the default link card URL unchanged', () => {
    expect(ogImageUrl('A', 'B', 'C', 'linkCard')).toBe(ogImageUrl('A', 'B', 'C'));
    expect(ogImageUrl('A', undefined, undefined, 'instagramSquare')).toMatch(/format=instagramSquare$/);
  });
});
