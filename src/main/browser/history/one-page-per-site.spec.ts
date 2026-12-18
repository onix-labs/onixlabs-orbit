import { describe, expect, it } from 'vitest';

import { onePagePerSite } from './one-page-per-site';
import type { VisitedPage } from './visited-page';

function page(url: string, visits: number, lastVisitedAt: number = 0): VisitedPage {
  return { url, title: url, visits, lastVisitedAt };
}

function urls(pages: ReadonlyArray<VisitedPage>): ReadonlyArray<string> {
  return pages.map((visited: VisitedPage): string => visited.url);
}

describe('onePagePerSite', (): void => {
  it('shows each site once, by its most visited page', (): void => {
    const pages: ReadonlyArray<VisitedPage> = [
      page('https://x.com/home', 9),
      page('https://www.facebook.com/login', 6),
      page('https://x.com/notifications', 5),
      page('https://github.com/', 4),
    ];
    expect(urls(onePagePerSite(pages, 8))).toEqual([
      'https://x.com/home',
      'https://www.facebook.com/login',
      'https://github.com/',
    ]);
  });

  it('ranks a site by its visits across all its pages', (): void => {
    const pages: ReadonlyArray<VisitedPage> = [
      page('https://news.example/', 5),
      page('https://github.com/onix-labs/one', 3),
      page('https://github.com/onix-labs/two', 3),
    ];
    expect(urls(onePagePerSite(pages, 8))).toEqual(['https://github.com/onix-labs/one', 'https://news.example/']);
  });

  it('counts a host with and without www as one site', (): void => {
    const pages: ReadonlyArray<VisitedPage> = [page('https://www.google.com/', 4), page('https://google.com/maps', 2)];
    expect(urls(onePagePerSite(pages, 8))).toEqual(['https://www.google.com/']);
  });

  it('breaks a tie by the latest visit, and stops at the limit', (): void => {
    const pages: ReadonlyArray<VisitedPage> = [
      page('https://older.example/', 2, 100),
      page('https://newer.example/', 2, 200),
      page('https://third.example/', 1, 300),
    ];
    expect(urls(onePagePerSite(pages, 2))).toEqual(['https://newer.example/', 'https://older.example/']);
  });

  it('leaves out pages that are not on a web host', (): void => {
    const pages: ReadonlyArray<VisitedPage> = [page('file:///Users/me/page.html', 9), page('https://a.example/', 1)];
    expect(urls(onePagePerSite(pages, 8))).toEqual(['https://a.example/']);
  });
});
