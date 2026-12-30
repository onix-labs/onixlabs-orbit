import type { BrowserState } from '@shared/browser/browser-state';
import type { TabState } from '@shared/browser/tab-state';
import { unlockedWindow } from '@shared/browser/unlocked-window';
import type { MenuEntry } from '@shared/popups/menu-entry';
import { describe, expect, it } from 'vitest';

import { tabIdOf } from '../testing/tab-id-of';
import { buildTabMenu } from './build-tab-menu';

function tab(id: string, overrides: Partial<TabState> = {}): TabState {
  return {
    id: tabIdOf(id),
    url: 'https://a.example/',
    title: 'A',
    faviconUrl: undefined,
    isLoading: false,
    canGoBack: false,
    canGoForward: false,
    isPinned: false,
    isAudible: false,
    isMuted: false,
    zoomFactor: 1,
    blockedCount: 0,
    internalPage: undefined,
    error: undefined,
    ...overrides,
  };
}

function find(entries: ReadonlyArray<MenuEntry>, id: string): MenuEntry | undefined {
  return entries.find((entry: MenuEntry): boolean => entry.id === id);
}

describe('buildTabMenu', (): void => {
  const first: TabState = tab('tab-1');
  const state: BrowserState = {
    tabs: [first, tab('tab-2')],
    activeTabId: first.id,
    isPrivate: false,
    lock: unlockedWindow,
    canReopenClosedTab: false,
  };

  it('offers to pin, mute, duplicate and close', (): void => {
    const menu: ReadonlyArray<MenuEntry> = buildTabMenu(first, state, 'darwin');
    expect(find(menu, 'pin')).toBeDefined();
    expect(find(menu, 'mute')).toBeDefined();
    expect(find(menu, 'close-others')?.disabled).toBe(false);
    expect(find(menu, 'reopen-closed')?.disabled).toBe(true);
  });

  it('offers docking a web page as an app, after pinning, and nothing else', (): void => {
    const menu: ReadonlyArray<MenuEntry> = buildTabMenu(first, state, 'darwin');
    const ids: ReadonlyArray<string> = menu.map((entry: MenuEntry): string => entry.id);
    expect(ids.indexOf('dock')).toBe(ids.indexOf('pin') + 1);
    expect(find(menu, 'dock')?.disabled).toBe(false);
    const file: TabState = tab('tab-1', { url: 'file:///Users/ada/page.html' });
    expect(find(buildTabMenu(file, state, 'darwin'), 'dock')?.disabled).toBe(true);
  });

  it('offers to unpin and unmute what is pinned and muted', (): void => {
    const menu: ReadonlyArray<MenuEntry> = buildTabMenu(
      tab('tab-1', { isPinned: true, isMuted: true }),
      state,
      'darwin',
    );
    expect(find(menu, 'unpin')).toBeDefined();
    expect(find(menu, 'unmute')).toBeDefined();
  });

  it('does not offer closing while the tabs are locked', (): void => {
    const menu: ReadonlyArray<MenuEntry> = buildTabMenu(
      first,
      { ...state, lock: { ...unlockedWindow, lockTabs: true } },
      'darwin',
    );
    expect(find(menu, 'close')?.disabled).toBe(true);
    expect(find(menu, 'close-others')?.disabled).toBe(true);
    expect(find(menu, 'close-to-right')?.disabled).toBe(true);
    expect(find(menu, 'move-to-new-window')?.disabled).toBe(true);
  });

  it('offers closing the tabs to the right only when there are some', (): void => {
    expect(find(buildTabMenu(first, state, 'darwin'), 'close-to-right')?.disabled).toBe(false);
    expect(find(buildTabMenu(tab('tab-2'), state, 'darwin'), 'close-to-right')?.disabled).toBe(true);
  });

  it('offers moving a tab to a new window only when the window has another', (): void => {
    expect(find(buildTabMenu(first, state, 'darwin'), 'move-to-new-window')?.disabled).toBe(false);
    expect(find(buildTabMenu(first, { ...state, tabs: [first] }, 'darwin'), 'move-to-new-window')?.disabled).toBe(true);
  });
});
