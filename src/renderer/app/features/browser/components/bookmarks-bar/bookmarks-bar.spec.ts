import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BookmarkKind } from '@shared/browser/bookmark-kind';
import type { BookmarkNode } from '@shared/browser/bookmark-node';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import type { BookmarkOpen } from './bookmark-open';
import { BookmarksBar } from './bookmarks-bar';

describe('BookmarksBar', (): void => {
  const nodes: ReadonlyArray<BookmarkNode> = [
    { id: 'a', kind: BookmarkKind.Bookmark, title: 'Orbit', url: 'https://orbit.example/', children: [] },
    { id: 'f', kind: BookmarkKind.Folder, title: 'Work', url: undefined, children: [] },
  ];
  let fixture: ComponentFixture<BookmarksBar>;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(BookmarksBar);
    fixture.componentRef.setInput('bookmarks', nodes);
    await fixture.whenStable();
  });

  it('opens a bookmark in the tab, or a new one with Command-click', (): void => {
    const seen: Array<BookmarkOpen> = [];
    fixture.componentInstance.open.subscribe((open: BookmarkOpen): void => {
      seen.push(open);
    });
    queryByTestId(fixture, 'bookmark-a')?.click();
    queryByTestId(fixture, 'bookmark-a')?.dispatchEvent(new MouseEvent('click', { metaKey: true }));
    expect(seen).toEqual([
      { url: 'https://orbit.example/', inNewTab: false },
      { url: 'https://orbit.example/', inNewTab: true },
    ]);
  });

  it('opens a folder on the bookmarks page', (): void => {
    const seen: Array<string> = [];
    fixture.componentInstance.openFolder.subscribe((node: BookmarkNode): void => {
      seen.push(node.id);
    });
    queryByTestId(fixture, 'bookmark-f')?.click();
    expect(seen).toEqual(['f']);
  });
});
