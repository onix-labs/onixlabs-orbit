import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { SearchShortcut } from '@shared/browser/search-shortcut';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { SearchShortcuts } from './search-shortcuts';

describe('SearchShortcuts', (): void => {
  let bridge: PreviewOrbitBridge;
  let fixture: ComponentFixture<SearchShortcuts>;

  async function settle(): Promise<void> {
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 0);
    });
    await fixture.whenStable();
  }

  function type(testId: string, value: string): void {
    const input: HTMLInputElement | null | undefined = queryByTestId(fixture, testId)?.querySelector('input');
    if (input === null || input === undefined) {
      throw new Error(`No ${testId}.`);
    }
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  function keywords(): ReadonlyArray<string> {
    return bridge.browser.preferences.searchShortcuts.map((shortcut: SearchShortcut): string => shortcut.keyword);
  }

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: bridge }] });
    fixture = TestBed.createComponent(SearchShortcuts);
    await settle();
  });

  it('adds a shortcut and removes one', async (): Promise<void> => {
    type('shortcut-keyword', 'MDN');
    type('shortcut-name', 'MDN Web Docs');
    type('shortcut-url', 'https://developer.mozilla.org/search?q=%s');
    queryByTestId(fixture, 'add-shortcut')?.click();
    await settle();
    expect(keywords()).toContain('mdn');
    queryByTestId(fixture, 'remove-shortcut-w')?.click();
    await settle();
    expect(keywords()).not.toContain('w');
  });

  it('refuses a shortcut that isn’t a web search page, or a word already taken', async (): Promise<void> => {
    type('shortcut-keyword', 'x');
    type('shortcut-name', 'X');
    type('shortcut-url', 'javascript:alert(%s)');
    queryByTestId(fixture, 'add-shortcut')?.click();
    await settle();
    expect(queryByTestId(fixture, 'shortcut-error')?.textContent).toContain('%s');
    type('shortcut-keyword', 'w');
    type('shortcut-url', 'https://x.example/?q=%s');
    queryByTestId(fixture, 'add-shortcut')?.click();
    await settle();
    expect(queryByTestId(fixture, 'shortcut-error')?.textContent).toContain('already');
    expect(keywords()).not.toContain('x');
  });
});
