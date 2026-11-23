import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { ImportOffer } from './import-offer';

describe('ImportOffer', (): void => {
  let bridge: PreviewOrbitBridge;

  beforeEach((): void => {
    bridge = new PreviewOrbitBridge();
    bridge.browser.otherBrowsers = [
      { id: 'chrome/Default', browser: 'Google Chrome', profile: 'Ada', canImport: true },
      { id: 'safari', browser: 'Safari', profile: 'Safari', canImport: false },
    ];
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: bridge }] });
  });

  async function render(): Promise<ComponentFixture<ImportOffer>> {
    const fixture: ComponentFixture<ImportOffer> = TestBed.createComponent(ImportOffer);
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 0);
    });
    await fixture.whenStable();
    return fixture;
  }

  it('offers the browsers it can import from, once', async (): Promise<void> => {
    const fixture: ComponentFixture<ImportOffer> = await render();
    expect(queryByTestId(fixture, 'import-offer')?.textContent).toContain('Import from Google Chrome (Ada)');
    expect(queryByTestId(fixture, 'import-offer-safari')).toBeUndefined();
    queryByTestId(fixture, 'import-offer-chrome/Default')?.click();
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 0);
    });
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'import-offer-result')?.textContent).toContain('Imported 2 bookmarks and 5 visits');
    expect(bridge.browser.preferences.importOffered).toBe(true);
    expect(queryByTestId(await render(), 'import-offer')).toBeUndefined();
  });

  it('goes away for good with Not Now', async (): Promise<void> => {
    const fixture: ComponentFixture<ImportOffer> = await render();
    queryByTestId(fixture, 'import-offer-not-now')?.click();
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 0);
    });
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'import-offer')).toBeUndefined();
    expect(bridge.browser.preferences.importOffered).toBe(true);
  });
});
