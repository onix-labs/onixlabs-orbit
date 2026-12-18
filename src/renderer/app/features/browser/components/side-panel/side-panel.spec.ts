import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BookmarkKind } from '@shared/browser/bookmark-kind';
import { isTabId } from '@shared/browser/is-tab-id';
import type { TabId } from '@shared/browser/tab-id';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import type { PopupAnchor } from '@shared/popups/popup-anchor';
import type { BookmarkAction } from '../bookmark-tree/bookmark-action';
import { BookmarkActionKind } from '../bookmark-tree/bookmark-action-kind';
import { SidePanel } from './side-panel';

describe('SidePanel', (): void => {
  let fixture: ComponentFixture<SidePanel>;

  beforeEach(async (): Promise<void> => {
    const id: string = 'tab-4';
    const second: string = 'tab-5';
    if (!isTabId(id) || !isTabId(second)) {
      throw new Error('Not a tab id.');
    }
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: new PreviewOrbitBridge() }] });
    fixture = TestBed.createComponent(SidePanel);
    fixture.componentRef.setInput('tabs', [
      {
        id,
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
      },
      {
        id: second,
        url: 'https://github.com/onix-labs',
        title: 'ONIXLabs',
        faviconUrl: 'https://github.com/favicon.ico',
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
      },
    ]);
    fixture.componentRef.setInput('activeTabId', id);
    fixture.componentRef.setInput('bookmarks', {
      root: {
        id: 'root',
        kind: BookmarkKind.Folder,
        title: 'Bookmarks',
        url: undefined,
        children: [
          { id: 'gh', kind: BookmarkKind.Bookmark, title: 'GitHub', url: 'https://github.com/', children: [] },
          {
            id: 'work',
            kind: BookmarkKind.Folder,
            title: 'Work',
            url: undefined,
            children: [
              { id: 'mail', kind: BookmarkKind.Bookmark, title: 'Mail', url: 'https://mail.example/', children: [] },
            ],
          },
        ],
      },
    });
    await fixture.whenStable();
  });

  it('lists the window’s tabs as rows and shows one when chosen', (): void => {
    const seen: Array<TabId> = [];
    fixture.componentInstance.activate.subscribe((id: TabId): void => {
      seen.push(id);
    });
    queryByTestId(fixture, 'side-tab-tab-4')?.click();
    expect(seen).toEqual(['tab-4']);
  });

  it('folds the tabs away', async (): Promise<void> => {
    queryByTestId(fixture, 'side-panel-tabs-toggle')?.click();
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'side-tab-tab-4')).toBeUndefined();
  });

  it('shows each tab’s site icon', (): void => {
    expect(queryByTestId(fixture, 'side-tab-tab-5')?.querySelector('img')?.getAttribute('src')).toBe(
      'https://github.com/favicon.ico',
    );
  });

  it('searches tabs and bookmarks together, wherever the bookmarks are filed', async (): Promise<void> => {
    const search: HTMLElement | undefined = queryByTestId(fixture, 'side-panel-search');
    if (!(search instanceof HTMLInputElement)) {
      throw new Error('No search field.');
    }
    search.value = 'git';
    search.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'side-tab-tab-4')).toBeUndefined();
    expect(queryByTestId(fixture, 'side-tab-tab-5')).not.toBeUndefined();
    expect(queryByTestId(fixture, 'tree-gh')).not.toBeUndefined();

    search.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'side-tab-tab-4')).not.toBeUndefined();
  });

  it('asks to bookmark the page from the bookmarks heading', (): void => {
    const anchors: Array<PopupAnchor> = [];
    fixture.componentInstance.bookmarkPage.subscribe((anchor: PopupAnchor): void => {
      anchors.push(anchor);
    });
    queryByTestId(fixture, 'side-panel-add-bookmark')?.click();
    expect(anchors).toHaveLength(1);
  });

  it('shows the list itself, with no folder round it', (): void => {
    expect(queryByTestId(fixture, 'tree-root')).toBeUndefined();
    expect(queryByTestId(fixture, 'tree-gh')).not.toBeUndefined();
    expect(queryByTestId(fixture, 'tree-work')).not.toBeUndefined();
  });

  it('names a new folder at the top of the list', async (): Promise<void> => {
    const actions: Array<BookmarkAction> = [];
    fixture.componentInstance.bookmarkAction.subscribe((action: BookmarkAction): void => {
      actions.push(action);
    });
    queryByTestId(fixture, 'side-panel-new-folder')?.click();
    await fixture.whenStable();
    const field: HTMLElement | undefined = queryByTestId(fixture, 'side-panel-new-folder-name');
    if (!(field instanceof HTMLInputElement)) {
      throw new Error('No folder name field.');
    }
    field.value = 'Reading';
    field.dispatchEvent(new Event('input'));
    field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    await fixture.whenStable();
    expect(actions).toEqual([{ kind: BookmarkActionKind.AddFolder, parentId: 'root', title: 'Reading' }]);
    expect(queryByTestId(fixture, 'side-panel-new-folder-name')).toBeUndefined();
  });

  it('keeps folders open through a search', async (): Promise<void> => {
    queryByTestId(fixture, 'tree-work')?.click();
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'tree-mail')).not.toBeUndefined();
    const search: HTMLElement | undefined = queryByTestId(fixture, 'side-panel-search');
    if (!(search instanceof HTMLInputElement)) {
      throw new Error('No search field.');
    }
    search.value = 'nothing like it';
    search.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    search.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'tree-mail')).not.toBeUndefined();
  });
});
