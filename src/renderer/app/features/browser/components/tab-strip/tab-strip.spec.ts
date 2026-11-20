import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { isTabId } from '@shared/browser/is-tab-id';
import type { TabId } from '@shared/browser/tab-id';
import type { TabState } from '@shared/browser/tab-state';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { TabStrip } from './tab-strip';

function tab(id: string, title: string): TabState {
  if (!isTabId(id)) {
    throw new Error(`${id} is not a tab id.`);
  }
  return {
    id,
    url: `https://${title}.example/`,
    title,
    faviconUrl: undefined,
    isLoading: false,
    canGoBack: false,
    canGoForward: false,
  };
}

describe('TabStrip', (): void => {
  let fixture: ComponentFixture<TabStrip>;
  const tabs: ReadonlyArray<TabState> = [tab('tab-1', 'first'), tab('tab-2', 'second')];

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(TabStrip);
    fixture.componentRef.setInput('tabs', tabs);
    fixture.componentRef.setInput('activeTabId', tabs[0]?.id);
    await fixture.whenStable();
  });

  it('marks the active tab as the current page', (): void => {
    const button: Element | null | undefined = queryByTestId(fixture, 'tab-tab-1')?.querySelector('.tab__select');
    expect(button?.getAttribute('aria-current')).toBe('page');
  });

  it('emits activate with the tab id when a tab is clicked', (): void => {
    const seen: Array<TabId> = [];
    fixture.componentInstance.activate.subscribe((id: TabId): void => {
      seen.push(id);
    });
    const button: Element | null | undefined = queryByTestId(fixture, 'tab-tab-2')?.querySelector('.tab__select');
    if (button instanceof HTMLElement) {
      button.click();
    }
    expect(seen).toEqual(['tab-2']);
  });

  it('emits closeTab with the tab id when its close button is clicked', (): void => {
    const seen: Array<TabId> = [];
    fixture.componentInstance.closeTab.subscribe((id: TabId): void => {
      seen.push(id);
    });
    queryByTestId(fixture, 'close-tab-1')?.click();
    expect(seen).toEqual(['tab-1']);
  });

  it('names each close button after its tab', (): void => {
    expect(queryByTestId(fixture, 'close-tab-2')?.getAttribute('aria-label')).toBe('Close second');
  });
});
