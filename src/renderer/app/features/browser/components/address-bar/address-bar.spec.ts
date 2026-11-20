import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { isTabId } from '@shared/browser/is-tab-id';
import { TabCommand } from '@shared/browser/tab-command';
import type { TabState } from '@shared/browser/tab-state';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { queryInputByTestId } from '../../../../../../testing/query-input-by-test-id';
import { AddressBar } from './address-bar';

function tab(): TabState {
  const id: string = 'tab-1';
  if (!isTabId(id)) {
    throw new Error('Not a tab id.');
  }
  return {
    id,
    url: 'https://onixlabs.io/',
    title: 'ONIXLabs',
    faviconUrl: undefined,
    isLoading: false,
    canGoBack: true,
    canGoForward: false,
  };
}

describe('AddressBar', (): void => {
  let fixture: ComponentFixture<AddressBar>;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(AddressBar);
    fixture.componentRef.setInput('tab', tab());
    await fixture.whenStable();
  });

  it('shows the address of the tab', (): void => {
    expect(queryInputByTestId(fixture, 'address')?.value).toBe('https://onixlabs.io/');
  });

  it('only lets the user go back when the tab can', (): void => {
    expect(queryByTestId(fixture, 'back')?.hasAttribute('disabled')).toBe(false);
    expect(queryByTestId(fixture, 'forward')?.hasAttribute('disabled')).toBe(true);
  });

  it('emits navigate with what the user typed', async (): Promise<void> => {
    const seen: Array<string> = [];
    fixture.componentInstance.navigate.subscribe((address: string): void => {
      seen.push(address);
    });
    const input: HTMLInputElement | undefined = queryInputByTestId(fixture, 'address');
    if (input === undefined) {
      throw new Error('No address field.');
    }
    input.dispatchEvent(new Event('focus'));
    input.value = '  tomato  ';
    input.dispatchEvent(new Event('input'));
    queryByTestId(fixture, 'address-bar')?.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect(seen).toEqual(['tomato']);
  });

  it('emits the reload command', (): void => {
    const seen: Array<TabCommand> = [];
    fixture.componentInstance.runCommand.subscribe((command: TabCommand): void => {
      seen.push(command);
    });
    queryByTestId(fixture, 'reload')?.click();
    expect(seen).toEqual([TabCommand.Reload]);
  });
});
