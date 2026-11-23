import type { BrowserState } from '@shared/browser/browser-state';
import { InternalPage } from '@shared/browser/internal-page';
import type { TabState } from '@shared/browser/tab-state';
import { unlockedWindow } from '@shared/browser/unlocked-window';
import type { MenuEntry } from '@shared/popups/menu-entry';
import { describe, expect, it } from 'vitest';

import { tabIdOf } from '../testing/tab-id-of';
import { AllTabsChoiceKind } from './all-tabs-choice-kind';
import { buildAllTabsMenu } from './build-all-tabs-menu';
import { readAllTabsChoice } from './read-all-tabs-choice';

function tab(id: string, overrides: Partial<TabState> = {}): TabState {
  return {
    id: tabIdOf(id),
    url: 'https://a.example/',
    title: id,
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

const state: BrowserState = {
  tabs: [
    tab('tab-1', { isPinned: true }),
    tab('tab-2', { faviconUrl: 'https://b.example/favicon.ico' }),
    tab('tab-3', { internalPage: InternalPage.History }),
  ],
  activeTabId: tabIdOf('tab-2'),
  isPrivate: false,
  lock: unlockedWindow,
  canReopenClosedTab: false,
};

describe('buildAllTabsMenu', (): void => {
  it('lists every tab, ticking the one showing, with its favicon', (): void => {
    const menu: ReadonlyArray<MenuEntry> = buildAllTabsMenu(state);
    expect(menu.map((entry: MenuEntry): string => entry.label)).toEqual(['tab-1', 'tab-2', 'tab-3']);
    expect(menu[1]).toMatchObject({ checked: true, imageUrl: 'https://b.example/favicon.ico' });
    expect(menu[0]?.icon).toBe('pin');
    expect(menu[2]?.icon).toBe('planet');
  });

  it('offers closing every tab but the pinned ones, and none while locked', (): void => {
    expect(buildAllTabsMenu(state).map((entry: MenuEntry): string | undefined => entry.action?.id)).toEqual([
      undefined,
      'close:tab-2',
      'close:tab-3',
    ]);
    const locked: ReadonlyArray<MenuEntry> = buildAllTabsMenu({
      ...state,
      lock: { ...unlockedWindow, lockTabs: true },
    });
    expect(locked.every((entry: MenuEntry): boolean => entry.action === undefined)).toBe(true);
  });

  it('reads back what was pressed', (): void => {
    const menu: ReadonlyArray<MenuEntry> = buildAllTabsMenu(state);
    expect(readAllTabsChoice(menu[2]?.id ?? '')).toEqual({ kind: AllTabsChoiceKind.Show, tabId: tabIdOf('tab-3') });
    expect(readAllTabsChoice(menu[2]?.action?.id ?? '')).toEqual({
      kind: AllTabsChoiceKind.Close,
      tabId: tabIdOf('tab-3'),
    });
    expect(readAllTabsChoice('close:nope')).toBeUndefined();
    expect(readAllTabsChoice('open:tab-1')).toBeUndefined();
  });
});
