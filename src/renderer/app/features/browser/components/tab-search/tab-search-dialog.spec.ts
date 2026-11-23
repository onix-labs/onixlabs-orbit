import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { isTabId } from '@shared/browser/is-tab-id';
import type { TabId } from '@shared/browser/tab-id';
import type { TabListing } from '@shared/browser/tab-listing';
import type { WindowTabRequest } from '@shared/browser/window-tab-request';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { TabSearchDialog } from './tab-search-dialog';

function tabId(value: string): TabId {
  const id: string = `tab-${value}`;
  if (!isTabId(id)) {
    throw new Error('Not a tab id.');
  }
  return id;
}

const tabs: ReadonlyArray<TabListing> = [
  {
    windowId: 1,
    tabId: tabId('1'),
    title: 'Weather',
    url: 'https://weather.example/',
    faviconUrl: undefined,
    isThisWindow: true,
  },
  {
    windowId: 2,
    tabId: tabId('2'),
    title: 'GitHub',
    url: 'https://github.com/',
    faviconUrl: undefined,
    isThisWindow: false,
  },
];

describe('TabSearchDialog', (): void => {
  let fixture: ComponentFixture<TabSearchDialog>;
  let closedWith: Array<WindowTabRequest | undefined>;

  beforeEach(async (): Promise<void> => {
    closedWith = [];
    TestBed.configureTestingModule({
      providers: [
        { provide: DIALOG_DATA, useValue: tabs },
        {
          provide: DialogRef,
          useValue: {
            close: (result?: WindowTabRequest): void => {
              closedWith.push(result);
            },
          },
        },
      ],
    });
    fixture = TestBed.createComponent(TabSearchDialog);
    await fixture.whenStable();
  });

  function input(): HTMLInputElement {
    const element: HTMLElement | undefined = queryByTestId(fixture, 'tab-search-input');
    if (!(element instanceof HTMLInputElement)) {
      throw new Error('No field.');
    }
    return element;
  }

  it('finds a tab in another window as the user types, and shows it on Return', async (): Promise<void> => {
    input().value = 'git';
    input().dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'tab-search-result-0')?.textContent).toContain('GitHub');
    expect(queryByTestId(fixture, 'tab-search-result-0')?.textContent).toContain('Another window');
    input().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(closedWith).toEqual([{ windowId: 2, tabId: tabId('2') }]);
  });

  it('moves through what it found with the arrow keys, and says when nothing matches', async (): Promise<void> => {
    input().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
    input().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(closedWith).toEqual([{ windowId: 2, tabId: tabId('2') }]);
    input().value = 'nothing like it';
    input().dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'tab-search-none')).toBeDefined();
  });
});
