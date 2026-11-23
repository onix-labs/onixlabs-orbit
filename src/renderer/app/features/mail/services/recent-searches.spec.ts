import { beforeEach, describe, expect, it } from 'vitest';

import { RecentSearches } from './recent-searches';

describe('RecentSearches', (): void => {
  beforeEach((): void => {
    localStorage.clear();
  });

  it('keeps the latest searches first, once each, and at most eight', (): void => {
    const recent: RecentSearches = new RecentSearches();
    for (const query of ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'Two']) {
      recent.remember(query);
    }

    expect(recent.list()).toEqual(['Two', 'nine', 'eight', 'seven', 'six', 'five', 'four', 'three']);
    expect(new RecentSearches().list()).toEqual(recent.list());
  });

  it('ignores stored nonsense', (): void => {
    localStorage.setItem('orbit.mail.recent-searches', '{"not":"a list"}');

    expect(new RecentSearches().list()).toEqual([]);
  });
});
