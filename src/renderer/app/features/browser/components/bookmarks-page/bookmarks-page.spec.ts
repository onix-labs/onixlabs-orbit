import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BookmarkNode } from '@shared/browser/bookmark-node';
import { beforeEach, describe, expect, it } from 'vitest';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { queryInputByTestId } from '../../../../../../testing/query-input-by-test-id';
import { BookmarksState } from '../../services/bookmarks-state';
import { BookmarksPage } from './bookmarks-page';

describe('BookmarksPage', (): void => {
  let bridge: PreviewOrbitBridge;
  let fixture: ComponentFixture<BookmarksPage>;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    await bridge.browser.addBookmark({ title: 'Orbit', url: 'https://orbit.example/' });
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: bridge }, BookmarksState] });
    await TestBed.inject(BookmarksState).start();
    fixture = TestBed.createComponent(BookmarksPage);
    await fixture.whenStable();
  });

  it('lists the bookmarks as one list, with no row for the root', (): void => {
    expect(queryByTestId(fixture, 'bookmark-row-root')).toBeUndefined();
    expect(queryByTestId(fixture, 'bookmark-row-b1')).toBeDefined();
    expect(queryByTestId(fixture, 'remove-b1')).toBeDefined();
  });

  it('adds a folder at the top of the list', async (): Promise<void> => {
    queryByTestId(fixture, 'new-bookmark-folder')?.click();
    await fixture.whenStable();
    const titles: ReadonlyArray<string> = (await bridge.browser.getBookmarks()).root.children.map(
      (node: BookmarkNode): string => node.title,
    );
    expect(titles).toEqual(['Orbit', 'New Folder']);
  });

  it('renames a bookmark', async (): Promise<void> => {
    queryByTestId(fixture, 'rename-b1')?.click();
    await fixture.whenStable();
    const field: HTMLInputElement | undefined = queryInputByTestId(fixture, 'rename-field');
    if (field === undefined) {
      throw new Error('No rename field.');
    }
    field.value = 'Orbit home';
    field.dispatchEvent(new Event('input'));
    field.form?.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect((await bridge.browser.getBookmarks()).root.children[0]?.title).toBe('Orbit home');
  });

  it('removes a bookmark', async (): Promise<void> => {
    queryByTestId(fixture, 'remove-b1')?.click();
    await fixture.whenStable();
    expect((await bridge.browser.getBookmarks()).root.children).toEqual([]);
  });
});
