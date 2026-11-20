import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { queryInputByTestId } from '../../../../../../testing/query-input-by-test-id';
import { BrowserStore } from '../../services/browser-store';
import { BrowserPage } from './browser-page';

describe('BrowserPage', (): void => {
  let bridge: PreviewOrbitBridge;
  let fixture: ComponentFixture<BrowserPage>;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: bridge }, BrowserStore] });
    fixture = TestBed.createComponent(BrowserPage);
    await fixture.whenStable();
    await fixture.whenStable();
  });

  it('shows the first tab and its address', (): void => {
    expect(queryByTestId(fixture, 'tab-tab-1')).toBeDefined();
    expect(queryInputByTestId(fixture, 'address')?.value).toBe('https://duckduckgo.com/');
  });

  it('opens a tab when the new tab button is pressed', async (): Promise<void> => {
    queryByTestId(fixture, 'new-tab')?.click();
    await fixture.whenStable();
    await expect(bridge.browser.getState()).resolves.toMatchObject({ tabs: [{}, {}] });
  });

  it('hides the page when the browser goes away', (): void => {
    fixture.destroy();
    expect(bridge.browser.lastBounds?.isVisible).toBe(false);
  });
});
