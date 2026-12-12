import type { BrowserState } from '@shared/browser/browser-state';
import type { TabState } from '@shared/browser/tab-state';
import { unlockedWindow } from '@shared/browser/unlocked-window';
import type { MenuEntry } from '@shared/popups/menu-entry';
import { describe, expect, it } from 'vitest';

import { tabIdOf } from '../testing/tab-id-of';
import { buildBrowserMenu } from './build-browser-menu';

const french: TabState = {
  id: tabIdOf('tab-1'),
  url: 'https://page.example/',
  title: 'Une page',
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
};

describe('buildBrowserMenu', (): void => {
  const state: BrowserState = {
    tabs: [],
    activeTabId: undefined,
    isPrivate: false,
    lock: { ...unlockedWindow, keepOnTop: true },
    canReopenClosedTab: false,
  };

  function find(entries: ReadonlyArray<MenuEntry>, id: string): MenuEntry | undefined {
    return entries.find((entry: MenuEntry): boolean => entry.id === id);
  }

  it('ticks the window lock options that are on', (): void => {
    const menu: ReadonlyArray<MenuEntry> = buildBrowserMenu(state, 'darwin');
    expect(find(menu, 'keep-on-top')?.checked).toBe(true);
    expect(find(menu, 'lock-tabs')?.checked).toBe(false);
  });

  it('does not offer to zoom, find or translate without a web page', (): void => {
    const menu: ReadonlyArray<MenuEntry> = buildBrowserMenu(state, 'darwin');
    expect(find(menu, 'zoom-in')?.disabled).toBe(true);
    expect(find(menu, 'find')?.disabled).toBe(true);
    expect(find(menu, 'translate-page')?.disabled).toBe(true);
  });

  it('offers to translate a web page', (): void => {
    const menu: ReadonlyArray<MenuEntry> = buildBrowserMenu(
      {
        ...state,
        tabs: [french],
        activeTabId: french.id,
      },
      'darwin',
    );
    expect(find(menu, 'translate-page')).toMatchObject({ label: 'Translate Page…', disabled: false });
  });

  it('does not offer to clear browsing data in a private window, which keeps none', (): void => {
    expect(find(buildBrowserMenu({ ...state, isPrivate: true }, 'darwin'), 'clear-browsing-data')?.disabled).toBe(true);
  });
});
