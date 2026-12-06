import { ImageResponse } from 'next/og';
import type { NextRequest } from 'next/server';
import { SOCIAL_FORMATS, type SocialFormatId } from '../../lib/social-images';

export const config = { runtime: 'edge' };

/**
 * Social preview card: /api/og?title=...&name=...&subtitle=...[&format=...]
 * `format` is a social format id (lib/social-images.ts); the default is the 1200x630 link card.
 * Name and role come from Contentful via SEOMeta; nothing identifying is hard-coded.
 */
export default function handler(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const title = (searchParams.get('title') || '').slice(0, 120);
  const name = (searchParams.get('name') || '').slice(0, 60);
  const subtitle = (searchParams.get('subtitle') || '').slice(0, 80);
  const format = SOCIAL_FORMATS[searchParams.get('format') as SocialFormatId] ?? SOCIAL_FORMATS.linkCard;
  // Type scales with the shorter side; tall formats get a narrower measure.
  const unit = Math.min(format.width, format.height) / 630;
  const tall = format.height > format.width;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: Math.round(72 * unit),
          background: '#0f1719',
          color: '#e4ecec',
        }}
      >
        <div style={{ fontSize: Math.round(30 * unit), letterSpacing: 4, textTransform: 'uppercase', color: '#5fc4cc' }}>{name}</div>
        <div style={{ fontSize: Math.round((tall ? 84 : 76) * unit), lineHeight: 1.1, fontWeight: 700, maxWidth: format.width - Math.round(144 * unit) }}>{title || name}</div>
        <div style={{ fontSize: Math.round(28 * unit), color: '#94a7aa' }}>{subtitle}</div>
      </div>
    ),
    {
      width: format.width,
      height: format.height,
      headers: { 'Cache-Control': 'public, max-age=86400, s-maxage=31536000, immutable' },
    }
  );
}
