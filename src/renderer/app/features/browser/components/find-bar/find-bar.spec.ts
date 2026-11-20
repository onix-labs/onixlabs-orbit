import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { isTabId } from '@shared/browser/is-tab-id';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { queryInputByTestId } from '../../../../../../testing/query-input-by-test-id';
import { FindBar } from './find-bar';
import type { FindQuery } from './find-query';

describe('FindBar', (): void => {
  let fixture: ComponentFixture<FindBar>;
  let seen: Array<FindQuery>;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(FindBar);
    seen = [];
    fixture.componentInstance.find.subscribe((query: FindQuery): void => {
      seen.push(query);
    });
    await fixture.whenStable();
  });

  function field(): HTMLInputElement {
    const input: HTMLInputElement | undefined = queryInputByTestId(fixture, 'find-text');
    if (input === undefined) {
      throw new Error('No field.');
    }
    return input;
  }

  it('finds as the user types, then moves through the matches', (): void => {
    field().value = 'orbit';
    field().dispatchEvent(new Event('input'));
    field().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    field().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', shiftKey: true }));
    expect(seen).toEqual([
      { text: 'orbit', forward: true, findNext: false },
      { text: 'orbit', forward: true, findNext: true },
      { text: 'orbit', forward: false, findNext: true },
    ]);
  });

  it('shows how many matches there are', async (): Promise<void> => {
    const tabId: string = 'tab-1';
    if (!isTabId(tabId)) {
      throw new Error('Not a tab id.');
    }
    fixture.componentRef.setInput('result', { tabId, activeMatch: 2, matches: 5 });
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'find-count')?.textContent).toBe('2 of 5');
  });

  it('closes on Escape', (): void => {
    let closed: boolean = false;
    fixture.componentInstance.closed.subscribe((): void => {
      closed = true;
    });
    field().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(closed).toBe(true);
  });
});
