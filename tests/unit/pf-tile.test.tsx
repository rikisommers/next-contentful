import React from 'react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import '../../elements/components/pf-tile';
import type { PfTile } from '../../elements/components/pf-tile';
import PostTileReone from '../../components/tile/post-tile-reone';
import PostTileMonks from '../../components/tile/post-tile-monks';
import PostTileListImg from '../../components/tile/post-tile-list-img';
import PostTileCs from '../../components/tile/post-tile-cs';
import PostTileFunky from '../../components/tile/post-tile-funky';
import PostTileImg from '../../components/tile/post-tile-img';
import PostTileColabs from '../../components/tile/post-tile-colabs';
import PostTileFormFun from '../../components/tile/post-tile-formfun';
import PostTileMount from '../../components/tile/post-tile-mount';
import PostTileOnto from '../../components/tile/post-tile-onto';
import PostTileOnto2 from '../../components/tile/post-tile-onto2';
import PostTileProjects from '../../components/tile/post-tile-projects';
import PostTileText from '../../components/tile/post-tile-text';
import type { ArticleSummary } from '../../lib/contentful/types';

const post = {
  title: 'Design systems',
  subtitle: 'A shared language',
  slug: 'design-systems',
  tags: ['tokens', 'react'],
  img: { url: 'https://images.ctfassets.net/x/y/z/cover.jpg', width: 800, height: 600 },
} as unknown as ArticleSummary;

/** IntersectionObserver stand-in that the test triggers by hand. */
class FakeObserver {
  static last: FakeObserver | null = null;
  targets: Element[] = [];
  options: IntersectionObserverInit;
  constructor(private callback: IntersectionObserverCallback, options: IntersectionObserverInit = {}) {
    this.options = options;
    FakeObserver.last = this;
  }
  observe(target: Element) { this.targets.push(target); }
  disconnect() { this.targets = []; }
  fire(isIntersecting: boolean) {
    this.callback(this.targets.map((target) => ({ target, isIntersecting }) as IntersectionObserverEntry), this as unknown as IntersectionObserver);
  }
}

afterEach(() => {
  document.body.replaceChildren();
  vi.unstubAllGlobals();
  FakeObserver.last = null;
});

describe('pf-tile', () => {
  it('watches its tile (not itself: it is display: contents) and marks it in view once', async () => {
    vi.stubGlobal('IntersectionObserver', FakeObserver);
    document.body.innerHTML = '<pf-tile><a class="group" href="/x">Tile</a></pf-tile>';
    const el = document.querySelector('pf-tile') as PfTile;
    await el.updateComplete;
    expect(el.shadowRoot?.querySelector('slot')).not.toBeNull();
    const observer = FakeObserver.last!;
    expect(observer.targets).toEqual([el.querySelector('a')]);
    expect(observer.options.threshold).toBe(0.5);

    const onInView = vi.fn();
    el.addEventListener('pf-in-view', onInView);
    observer.fire(false);
    await el.updateComplete;
    expect(el.hasAttribute('in-view')).toBe(false);
    observer.fire(true);
    await el.updateComplete;
    expect(el.inView).toBe(true);
    expect(el.hasAttribute('in-view')).toBe(true);
    expect(onInView).toHaveBeenCalledTimes(1);
    expect(observer.targets).toEqual([]); // stops watching
  });

  it('watches a tile that arrives after it connects', async () => {
    vi.stubGlobal('IntersectionObserver', FakeObserver);
    const el = document.createElement('pf-tile');
    document.body.append(el);
    await el.updateComplete;
    expect(FakeObserver.last).toBeNull();
    const link = document.createElement('a');
    el.append(link);
    await new Promise((r) => setTimeout(r)); // slotchange
    expect(FakeObserver.last?.targets).toEqual([link]);
  });

  it('installs its entrance rules in the document once', async () => {
    vi.stubGlobal('IntersectionObserver', FakeObserver);
    document.body.innerHTML = '<pf-tile><a></a></pf-tile><pf-tile><a></a></pf-tile>';
    const rules = [
      ...document.adoptedStyleSheets.flatMap((sheet) => [...sheet.cssRules].map((r) => r.cssText)),
      ...[...document.querySelectorAll('style[data-pf-tile]')].map((s) => s.textContent ?? ''),
    ].join('\n');
    expect(rules).toContain('.pf-tile__zoom');
    expect(rules.match(/pf-tile:not\(\[in-view\]\) \.pf-tile__zoom/g)).toHaveLength(1);
  });

  it('shows the tile at once without IntersectionObserver', async () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    document.body.innerHTML = '<pf-tile><a href="/x">Tile</a></pf-tile>';
    const el = document.querySelector('pf-tile') as PfTile;
    await el.updateComplete;
    await el.updateComplete;
    expect(el.hasAttribute('in-view')).toBe(true);
  });
});

describe('Post tiles', () => {
  const tiles = {
    PostTileReone, PostTileMonks, PostTileListImg, PostTileCs, PostTileFunky, PostTileImg, PostTileColabs,
    PostTileFormFun, PostTileMount, PostTileOnto, PostTileOnto2, PostTileProjects, PostTileText,
  };

  it.each(Object.entries(tiles))('%s server-renders a link to the article, with no Motion styles', (_, Tile) => {
    const html = renderToString(<Tile post={post} aspect="square" />);
    const host = document.createElement('div');
    host.innerHTML = html;
    expect(host.querySelector('a')?.getAttribute('href')).toBe('/articles/design-systems');
    // Motion leaves inline transforms and opacity on its elements; CSS does the effects now.
    expect(html).not.toMatch(/style="[^"]*(opacity:\s*0|transform:\s*(scale|translate)[^"]*\(1\.[23])/);
  });

  it('wraps the tiles with an entrance in pf-tile, with the zoom and slide-in hooks', () => {
    for (const Tile of [PostTileReone, PostTileMonks, PostTileListImg]) {
      const html = renderToString(<Tile post={post} />);
      expect(html).toContain('<pf-tile><a'); // React may put an image preload first
      expect(html).toContain('pf-tile__zoom');
    }
    expect(renderToString(<PostTileReone post={post} />)).toContain('pf-tile__enter');
    expect(renderToString(<PostTileMonks post={post} />)).toContain('tile-nudge');
  });

  it('plays hover effects on keyboard focus too', () => {
    for (const Tile of [PostTileCs, PostTileFunky, PostTileImg, PostTileColabs, PostTileMount, PostTileOnto]) {
      expect(renderToString(<Tile post={post} />)).toContain('group-focus-visible:');
    }
  });
});
