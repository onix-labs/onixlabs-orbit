import type { BrowserState } from '@shared/browser/browser-state';
import { unlockedWindow } from '@shared/browser/unlocked-window';
import type { MenuEntry } from '@shared/popups/menu-entry';
import { describe, expect, it } from 'vitest';

import { buildBrowserMenu } from './build-browser-menu';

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

  it('does not offer to zoom or find without a web page', (): void => {
    const menu: ReadonlyArray<MenuEntry> = buildBrowserMenu(state, 'darwin');
    expect(find(menu, 'zoom-in')?.disabled).toBe(true);
    expect(find(menu, 'find')?.disabled).toBe(true);
  });

  it('does not offer to clear browsing data in a private window, which keeps none', (): void => {
    expect(find(buildBrowserMenu({ ...state, isPrivate: true }, 'darwin'), 'clear-browsing-data')?.disabled).toBe(true);
  });
});
