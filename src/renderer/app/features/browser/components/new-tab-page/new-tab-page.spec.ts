import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BookmarkKind } from '@shared/browser/bookmark-kind';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { queryInputByTestId } from '../../../../../../testing/query-input-by-test-id';
import { NewTabPage } from './new-tab-page';

describe('NewTabPage', (): void => {
  let fixture: ComponentFixture<NewTabPage>;
  let seen: Array<string>;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(NewTabPage);
    fixture.componentRef.setInput('bookmarks', {
      bar: {
        id: 'bar',
        kind: BookmarkKind.Folder,
        title: 'Bookmarks Bar',
        url: undefined,
        children: [
          { id: 'a', kind: BookmarkKind.Bookmark, title: 'Orbit', url: 'https://orbit.example/', children: [] },
        ],
      },
      other: { id: 'other', kind: BookmarkKind.Folder, title: 'Other Bookmarks', url: undefined, children: [] },
    });
    seen = [];
    fixture.componentInstance.navigate.subscribe((input: string): void => {
      seen.push(input);
    });
    await fixture.whenStable();
  });

  it('searches for what was typed', async (): Promise<void> => {
    const field: HTMLInputElement | undefined = queryInputByTestId(fixture, 'new-tab-search');
    if (field === undefined) {
      throw new Error('No search box.');
    }
    field.value = 'tomato';
    field.dispatchEvent(new Event('input'));
    field.form?.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect(seen).toEqual(['tomato']);
  });

  it('goes to a bookmark in one click', (): void => {
    queryByTestId(fixture, 'shortcut-a')?.click();
    expect(seen).toEqual(['https://orbit.example/']);
  });
});
