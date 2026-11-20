import { type ComponentFixture, TestBed } from '@angular/core/testing';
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

  it('lists the bookmarks under their folders, the fixed folders kept', (): void => {
    expect(queryByTestId(fixture, 'bookmark-row-bar')).toBeDefined();
    expect(queryByTestId(fixture, 'bookmark-row-b1')).toBeDefined();
    expect(queryByTestId(fixture, 'remove-bar')).toBeUndefined();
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
    expect((await bridge.browser.getBookmarks()).bar.children[0]?.title).toBe('Orbit home');
  });

  it('removes a bookmark', async (): Promise<void> => {
    queryByTestId(fixture, 'remove-b1')?.click();
    await fixture.whenStable();
    expect((await bridge.browser.getBookmarks()).bar.children).toEqual([]);
  });
});
