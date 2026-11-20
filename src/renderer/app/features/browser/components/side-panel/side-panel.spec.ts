import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BookmarkKind } from '@shared/browser/bookmark-kind';
import { isTabId } from '@shared/browser/is-tab-id';
import type { TabId } from '@shared/browser/tab-id';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { SidePanel } from './side-panel';

describe('SidePanel', (): void => {
  let fixture: ComponentFixture<SidePanel>;

  beforeEach(async (): Promise<void> => {
    const id: string = 'tab-4';
    if (!isTabId(id)) {
      throw new Error('Not a tab id.');
    }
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
        internalPage: undefined,
        error: undefined,
      },
    ]);
    fixture.componentRef.setInput('bookmarks', {
      bar: { id: 'bar', kind: BookmarkKind.Folder, title: 'Bookmarks Bar', url: undefined, children: [] },
      other: { id: 'other', kind: BookmarkKind.Folder, title: 'Other Bookmarks', url: undefined, children: [] },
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
});
