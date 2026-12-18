import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BookmarkKind } from '@shared/browser/bookmark-kind';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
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

  it('takes the keyboard when it opens', (): void => {
    expect(document.activeElement).toBe(queryInputByTestId(fixture, 'new-tab-search'));
  });

  it('shows each tile’s site icon where one is kept, and its symbol where none is', async (): Promise<void> => {
    fixture.componentRef.setInput('topSites', [
      { url: 'https://news.example/today', title: 'News' },
      { url: 'https://quiet.example/', title: 'Quiet' },
    ]);
    fixture.componentRef.setInput(
      'icons',
      new Map<string, string>([
        ['orbit.example', 'data:image/png;base64,T1JC'],
        ['news.example', 'data:image/png;base64,TkVX'],
      ]),
    );
    await fixture.whenStable();
    const icons: ReadonlyArray<string | null> = [
      ...hostElement(fixture).querySelectorAll<HTMLElement>('.start__badge'),
    ].map((badge: HTMLElement): string | null => badge.querySelector('img')?.getAttribute('src') ?? null);
    expect(icons).toEqual(['data:image/png;base64,T1JC', 'data:image/png;base64,TkVX', null]);
  });
});

describe('NewTabPage opening while the user types elsewhere', (): void => {
  it('leaves the keyboard in the field the user is typing in', async (): Promise<void> => {
    const address: HTMLInputElement = document.createElement('input');
    document.body.append(address);
    address.focus();
    try {
      const fixture: ComponentFixture<NewTabPage> = TestBed.createComponent(NewTabPage);
      fixture.componentRef.setInput('bookmarks', {
        bar: { id: 'bar', kind: BookmarkKind.Folder, title: 'Bookmarks Bar', url: undefined, children: [] },
        other: { id: 'other', kind: BookmarkKind.Folder, title: 'Other Bookmarks', url: undefined, children: [] },
      });
      await fixture.whenStable();
      expect(document.activeElement).toBe(address);
    } finally {
      address.remove();
    }
  });
});
