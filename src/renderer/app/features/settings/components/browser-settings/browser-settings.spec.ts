import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import type { BrowserState } from '@shared/browser/browser-state';
import type { TabState } from '@shared/browser/tab-state';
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
    expect(queryByTestId(fixture, 'search-engine')?.textContent).toContain('DuckDuckGo');
  });

  it('opens the site permissions page in the browser', async (): Promise<void> => {
    queryByTestId(fixture, 'open-site-permissions')?.click();
    await fixture.whenStable();
    const state: BrowserState = await bridge.browser.getState();
    expect(state.tabs.some((tab: TabState): boolean => tab.url === 'orbit://permissions')).toBe(true);
    expect(TestBed.inject(Router).url).toBe('/browser');
  });
});
