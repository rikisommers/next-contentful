import { NextResponse, type NextRequest } from 'next/server';

/**
 * Serves /articles/<slug>.md from pages/api/article-markdown.ts. Done here rather than as a
 * next.config rewrite, which would add the rewrite resolver to the browser bundle.
 */
export function proxy(request: NextRequest) {
  const match = /^\/articles\/([^/]+)\.md$/.exec(request.nextUrl.pathname);
  if (!match) return NextResponse.next();
  const url = request.nextUrl.clone();
  url.pathname = '/api/article-markdown';
  url.search = `?slug=${encodeURIComponent(match[1])}`;
  return NextResponse.rewrite(url);
}

// Only .md URLs reach the proxy; article pages are served straight from the cache.
export const config = { matcher: '/articles/:slug([^/]+\\.md)' };
