import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import type { BrowserState } from '@shared/browser/browser-state';
import { SearchEngine } from '@shared/browser/search-engine';
import type { TabState } from '@shared/browser/tab-state';
import { NewTabShows } from '@shared/models/new-tab-shows';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { SettingsState } from '../../../../core/settings/settings-state';
import { PlaceholderPage } from '../../../../shared/ui/placeholder-page/placeholder-page';
import { BrowserSettings } from './browser-settings';

describe('BrowserSettings', (): void => {
  let bridge: PreviewOrbitBridge;
  let fixture: ComponentFixture<BrowserSettings>;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'browser', component: PlaceholderPage }]),
        { provide: OrbitBridge, useValue: bridge },
      ],
    });
    await TestBed.inject(SettingsState).start();
    fixture = TestBed.createComponent(BrowserSettings);
    await fixture.whenStable();
  });

  it('shows the home page and the search engine', (): void => {
    expect(queryByTestId(fixture, 'home-page')?.querySelector('input')?.value).toBe('https://duckduckgo.com/');
    expect(queryByTestId(fixture, 'search-engine')?.querySelector('select')?.value).toBe(SearchEngine.DuckDuckGo);
    expect(queryByTestId(fixture, 'custom-search-url')).toBeUndefined();
  });

  it('says where suggestions come from, and that a custom engine gives none', async (): Promise<void> => {
    expect(queryByTestId(fixture, 'search-suggestions-note')?.textContent).toContain('to DuckDuckGo');
    const select: HTMLSelectElement | null | undefined = queryByTestId(fixture, 'search-engine')?.querySelector(
      'select',
    );
    if (select === null || select === undefined) {
      throw new Error('No search engine choice.');
    }
    select.value = SearchEngine.Google;
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'search-suggestions-note')?.textContent).toContain('to Google');
    select.value = SearchEngine.Custom;
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'search-suggestions-note')?.textContent).toContain('a custom engine gives none');
  });

  it('keeps what new tabs show', async (): Promise<void> => {
    const select: HTMLSelectElement | null | undefined = queryByTestId(fixture, 'new-tab-shows')?.querySelector(
      'select',
    );
    if (select === null || select === undefined) {
      throw new Error('No choice of what new tabs show.');
    }
    expect(select.value).toBe(NewTabShows.NewTabPage);
    select.value = NewTabShows.HomePage;
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect((await bridge.settings.get()).newTabShows).toBe(NewTabShows.HomePage);
  });

  it('keeps a chosen engine at once, and a custom one once its address is saved', async (): Promise<void> => {
    const select: HTMLSelectElement | null | undefined = queryByTestId(fixture, 'search-engine')?.querySelector(
      'select',
    );
    if (select === null || select === undefined) {
      throw new Error('No search engine choice.');
    }
    select.value = SearchEngine.Brave;
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect((await bridge.browser.getSearchSettings()).engine).toBe(SearchEngine.Brave);

    select.value = SearchEngine.Custom;
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect((await bridge.browser.getSearchSettings()).engine).toBe(SearchEngine.Brave);
    const input: HTMLInputElement | null | undefined = queryByTestId(fixture, 'custom-search-url')?.querySelector(
      'input',
    );
    if (input === null || input === undefined) {
      throw new Error('No custom search address.');
    }
    input.value = 'https://find.example/?q=%s';
    input.dispatchEvent(new Event('input'));
    queryByTestId(fixture, 'save-custom-search')?.click();
    await fixture.whenStable();
    expect(await bridge.browser.getSearchSettings()).toEqual({
      engine: SearchEngine.Custom,
      customUrl: 'https://find.example/?q=%s',
      suggestionsEnabled: true,
    });
  });

  it('turns search suggestions off', async (): Promise<void> => {
    queryByTestId(fixture, 'search-suggestions')?.querySelector('input')?.click();
    await fixture.whenStable();
    expect((await bridge.browser.getSearchSettings()).suggestionsEnabled).toBe(false);
  });

  it('opens the site permissions page in the browser', async (): Promise<void> => {
    queryByTestId(fixture, 'open-site-permissions')?.click();
    await fixture.whenStable();
    const state: BrowserState = await bridge.browser.getState();
    expect(state.tabs.some((tab: TabState): boolean => tab.url === 'orbit://permissions')).toBe(true);
    expect(TestBed.inject(Router).url).toBe('/browser');
  });
});
