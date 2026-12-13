import { describe, expect, it } from 'vitest';

import { isForPageArriving } from './is-for-page-arriving';

describe('isForPageArriving', (): void => {
  it('counts everything for a page in place', (): void => {
    expect(isForPageArriving(undefined, 'https://left.example/')).toBe(true);
    expect(isForPageArriving(undefined, '')).toBe(true);
  });

  it('counts what the arriving page’s site asked for, before the tab hears it has arrived', (): void => {
    expect(isForPageArriving('http://127.0.0.1:4000/ads?1', 'http://127.0.0.1:4000/ads?1')).toBe(true);
    expect(isForPageArriving('https://news.example/story', 'https://news.example/')).toBe(true);
  });

  it('doesn’t count what the page being left sends meanwhile', (): void => {
    expect(isForPageArriving('https://news.example/story', 'https://duckduckgo.com/')).toBe(false);
  });

  it('doesn’t count a request that doesn’t say who asked while a page arrives', (): void => {
    expect(isForPageArriving('https://news.example/story', '')).toBe(false);
  });
});
