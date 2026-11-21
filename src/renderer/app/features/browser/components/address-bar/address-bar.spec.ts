import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { isTabId } from '@shared/browser/is-tab-id';
import { ShellCommand } from '@shared/browser/shell-command';
import { TabCommand } from '@shared/browser/tab-command';
import type { TabState } from '@shared/browser/tab-state';
import { SuggestionKind } from '@shared/popups/suggestion-kind';
import { beforeEach, describe, expect, it } from 'vitest';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { queryInputByTestId } from '../../../../../../testing/query-input-by-test-id';
import { BrowserStore } from '../../services/browser-store';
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
    isPinned: false,
    isAudible: false,
    isMuted: false,
    zoomFactor: 1,
    internalPage: undefined,
    error: undefined,
  };
}

describe('AddressBar', (): void => {
  let bridge: PreviewOrbitBridge;
  let fixture: ComponentFixture<AddressBar>;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: OrbitBridge, useValue: bridge }, BrowserStore],
    });
    await TestBed.inject(BrowserStore).start();
    fixture = TestBed.createComponent(AddressBar);
    fixture.componentRef.setInput('tab', tab());
    await fixture.whenStable();
  });

  function address(): HTMLInputElement {
    const input: HTMLInputElement | undefined = queryInputByTestId(fixture, 'address');
    if (input === undefined) {
      throw new Error('No address field.');
    }
    return input;
  }

  it('shows the address of the tab', (): void => {
    expect(address().value).toBe('https://onixlabs.io/');
  });

  it('only lets the user go back when the tab can', (): void => {
    expect(queryByTestId(fixture, 'back')?.hasAttribute('disabled')).toBe(false);
    expect(queryByTestId(fixture, 'forward')?.hasAttribute('disabled')).toBe(true);
  });

  it('emits navigate with what the user typed', async (): Promise<void> => {
    const seen: Array<string> = [];
    fixture.componentInstance.navigate.subscribe((value: string): void => {
      seen.push(value);
    });
    address().dispatchEvent(new Event('focus'));
    address().value = '  tomato  ';
    address().dispatchEvent(new Event('input'));
    await fixture.whenStable();
    queryByTestId(fixture, 'address-bar')?.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect(seen).toEqual(['tomato']);
  });

  it('goes to the suggestion chosen with the arrow keys', async (): Promise<void> => {
    const seen: Array<string> = [];
    fixture.componentInstance.navigate.subscribe((value: string): void => {
      seen.push(value);
    });
    address().value = 'orbit';
    address().dispatchEvent(new Event('input'));
    await fixture.whenStable();
    address().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
    await fixture.whenStable();
    queryByTestId(fixture, 'address-bar')?.dispatchEvent(new Event('submit'));
    expect(seen).toEqual(['https://duckduckgo.com/?q=orbit']);
  });

  it('goes to a suggestion clicked in the pop-up', async (): Promise<void> => {
    const seen: Array<string> = [];
    fixture.componentInstance.navigate.subscribe((value: string): void => {
      seen.push(value);
    });
    bridge.browser.chooseSuggestion({ kind: SuggestionKind.History, title: 'Orbit', url: 'https://orbit.example/' });
    await fixture.whenStable();
    expect(seen).toEqual(['https://orbit.example/']);
  });

  it('takes the keyboard when the menu asks for the address bar', async (): Promise<void> => {
    bridge.browser.sendShellCommand({ command: ShellCommand.FocusAddress });
    await fixture.whenStable();
    expect(document.activeElement).toBe(address());
  });

  it('shows the zoom when it isn’t 100%, and resets it when clicked', async (): Promise<void> => {
    expect(queryByTestId(fixture, 'zoom-reset')).toBeUndefined();
    fixture.componentRef.setInput('tab', { ...tab(), zoomFactor: 1.25 });
    await fixture.whenStable();
    const seen: Array<TabCommand> = [];
    fixture.componentInstance.runCommand.subscribe((command: TabCommand): void => {
      seen.push(command);
    });
    expect(queryByTestId(fixture, 'zoom-reset')?.textContent.trim()).toBe('125%');
    queryByTestId(fixture, 'zoom-reset')?.click();
    expect(seen).toEqual([TabCommand.ZoomReset]);
  });

  it('emits the reload command', (): void => {
    const seen: Array<TabCommand> = [];
    fixture.componentInstance.runCommand.subscribe((command: TabCommand): void => {
      seen.push(command);
    });
    queryByTestId(fixture, 'reload')?.click();
    expect(seen).toEqual([TabCommand.Reload]);
  });

  it('shows only the site while the field is not being edited, keeping the full address', async (): Promise<void> => {
    fixture.componentRef.setInput('tab', { ...tab(), url: 'https://www.onixlabs.io/Products/DotNet' });
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'address-short')?.textContent.trim()).toBe('onixlabs.io');
    expect(queryInputByTestId(fixture, 'address')?.value).toBe('https://www.onixlabs.io/Products/DotNet');
  });

  it('shows the full address once the field is focused', async (): Promise<void> => {
    fixture.componentRef.setInput('tab', { ...tab(), url: 'https://www.onixlabs.io/Products/DotNet' });
    await fixture.whenStable();
    queryInputByTestId(fixture, 'address')?.dispatchEvent(new Event('focus'));
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'address-short')).toBeUndefined();
  });
});
