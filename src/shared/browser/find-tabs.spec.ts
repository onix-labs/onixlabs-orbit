import { describe, expect, it } from 'vitest';

import { findTabs } from './find-tabs';
import { isTabId } from './is-tab-id';
import type { TabId } from './tab-id';
import type { TabListing } from './tab-listing';

function tab(id: string, title: string, url: string, isThisWindow: boolean): TabListing {
  const tabId: string = `tab-${id}`;
  if (!isTabId(tabId)) {
    throw new Error('Not a tab id.');
  }
  const typed: TabId = tabId;
  return { windowId: isThisWindow ? 1 : 2, tabId: typed, title, url, faviconUrl: undefined, isThisWindow };
}

const tabs: ReadonlyArray<TabListing> = [
  tab('1', 'Orbit pull requests', 'https://github.com/onix-labs/orbit/pulls', false),
  tab('2', 'Weather in London', 'https://weather.example/london', true),
  tab('3', 'GitHub home', 'https://github.com/', true),
];

describe('findTabs', (): void => {
  it('finds tabs by title or address, this window’s first', (): void => {
    expect(findTabs(tabs, 'github').map((found: TabListing): string => found.title)).toEqual([
      'GitHub home',
      'Orbit pull requests',
    ]);
  });

  it('needs every word, in any case', (): void => {
    expect(findTabs(tabs, 'ORBIT pulls').map((found: TabListing): string => found.title)).toEqual([
      'Orbit pull requests',
    ]);
    expect(findTabs(tabs, 'orbit weather')).toEqual([]);
  });

  it('lists every tab for nothing typed', (): void => {
    expect(findTabs(tabs, '  ')).toHaveLength(3);
  });
});
