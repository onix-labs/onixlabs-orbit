import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { ContentBlocker } from './content-blocker';
import { parseFilterLists } from './parse-filter-lists';
import { filterListSources } from './filter-list-sources';
import type { FilterListSource } from './filter-list-source';

const lists: string = [
  '||ads.example^',
  '/banners/*$image',
  '@@||ads.example/allowed.js^',
  '||tracker.example^$third-party',
].join('\n');

const noSite: (host: string) => boolean = (): boolean => false;

function blocker(): ContentBlocker {
  const made: ContentBlocker = new ContentBlocker();
  made.load(parseFilterLists([lists]).serialize());
  return made;
}

describe('ContentBlocker', (): void => {
  it('blocks what the lists name, and lets everything else through', (): void => {
    const blocking: ContentBlocker = blocker();
    expect(
      blocking.shouldBlock(
        {
          url: 'https://ads.example/ad.js',
          pageUrl: 'https://news.example/',
          resourceType: 'script',
        },
        noSite,
      ),
    ).toBe(true);
    expect(
      blocking.shouldBlock(
        {
          url: 'https://news.example/banners/top.gif',
          pageUrl: 'https://news.example/',
          resourceType: 'image',
        },
        noSite,
      ),
    ).toBe(true);
    expect(
      blocking.shouldBlock(
        {
          url: 'https://news.example/story.js',
          pageUrl: 'https://news.example/',
          resourceType: 'script',
        },
        noSite,
      ),
    ).toBe(false);
  });

  it('honours the lists’ exceptions and options', (): void => {
    const blocking: ContentBlocker = blocker();
    expect(
      blocking.shouldBlock(
        {
          url: 'https://ads.example/allowed.js',
          pageUrl: 'https://news.example/',
          resourceType: 'script',
        },
        noSite,
      ),
    ).toBe(false);
    // A picture rule doesn't touch a script, and a third-party rule spares the site itself.
    expect(
      blocking.shouldBlock(
        {
          url: 'https://news.example/banners/a.js',
          pageUrl: 'https://news.example/',
          resourceType: 'script',
        },
        noSite,
      ),
    ).toBe(false);
    expect(
      blocking.shouldBlock(
        {
          url: 'https://tracker.example/t.js',
          pageUrl: 'https://tracker.example/',
          resourceType: 'script',
        },
        noSite,
      ),
    ).toBe(false);
    expect(
      blocking.shouldBlock(
        {
          url: 'https://tracker.example/t.js',
          pageUrl: 'https://news.example/',
          resourceType: 'script',
        },
        noSite,
      ),
    ).toBe(true);
  });

  it('always loads the page the user went to', (): void => {
    expect(
      blocker().shouldBlock(
        {
          url: 'https://ads.example/',
          pageUrl: 'https://ads.example/',
          resourceType: 'mainFrame',
        },
        noSite,
      ),
    ).toBe(false);
  });

  it('blocks nothing on a site the user turned it off for', (): void => {
    const blocking: ContentBlocker = blocker();
    expect(
      blocking.shouldBlock(
        {
          url: 'https://ads.example/ad.js',
          pageUrl: 'https://news.example/',
          resourceType: 'script',
        },
        (host: string): boolean => host === 'news.example',
      ),
    ).toBe(false);
  });

  it('blocks nothing before its lists load', (): void => {
    const blocking: ContentBlocker = new ContentBlocker();
    expect(blocking.isReady).toBe(false);
    expect(
      blocking.shouldBlock(
        {
          url: 'https://ads.example/ad.js',
          pageUrl: 'https://news.example/',
          resourceType: 'script',
        },
        noSite,
      ),
    ).toBe(false);
  });

  it('blocks with the shipped lists without slowing pages: well under a millisecond a request', (): void => {
    const shipped: ReadonlyArray<string> = filterListSources.map((source: FilterListSource): string =>
      readFileSync(join(__dirname, 'lists', `${source.name}.txt`), 'utf8'),
    );
    const blocking: ContentBlocker = new ContentBlocker();
    // Built on a thread of its own in Orbit; only taking the built engine waits.
    const built: Uint8Array = parseFilterLists(shipped).serialize();
    const loadStart: number = performance.now();
    blocking.load(built);
    const loadMs: number = performance.now() - loadStart;
    expect(
      blocking.shouldBlock(
        {
          url: 'https://securepubads.g.doubleclick.net/tag/js/gpt.js',
          pageUrl: 'https://news.example/',
          resourceType: 'script',
        },
        noSite,
      ),
    ).toBe(true);
    const requests: number = 5000;
    const start: number = performance.now();
    for (let index: number = 0; index < requests; index++) {
      blocking.shouldBlock(
        {
          url: `https://cdn${String(index % 50)}.example/assets/${String(index)}/app.js?v=${String(index)}`,
          pageUrl: 'https://news.example/article',
          resourceType: index % 2 === 0 ? 'script' : 'image',
        },
        noSite,
      );
    }
    const perRequestMs: number = (performance.now() - start) / requests;
    // Measured on the developer's Mac: about 0.014 ms a request; building the engine takes about
    // 370 ms (on its own thread), taking it in a few milliseconds.
    expect(perRequestMs).toBeLessThan(0.5);
    expect(loadMs).toBeLessThan(1000);
  });
});
