import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { OtherBrowserImport } from './other-browser-import';

describe('OtherBrowserImport', (): void => {
  let bridge: PreviewOrbitBridge;
  let fixture: ComponentFixture<OtherBrowserImport>;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    bridge.browser.otherBrowsers = [
      { id: 'chrome/Default', browser: 'Google Chrome', profile: 'Ada', canImport: true },
      {
        id: 'safari',
        browser: 'Safari',
        profile: 'Safari',
        canImport: false,
        note: 'In Safari, choose File › Export.',
      },
    ];
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: bridge }] });
    fixture = TestBed.createComponent(OtherBrowserImport);
    await settle();
  });

  async function settle(): Promise<void> {
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 0);
    });
    await fixture.whenStable();
  }

  it('says less in the setup wizard, and offers no choices when there is nothing to import', async (): Promise<void> => {
    fixture.componentRef.setInput('isBrief', true);
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'other-import-bookmarks')).toBeDefined();
    expect(queryByTestId(fixture, 'other-browsers')?.textContent).toContain('Google Chrome');

    bridge.browser.otherBrowsers = [];
    fixture = TestBed.createComponent(OtherBrowserImport);
    fixture.componentRef.setInput('isBrief', true);
    await settle();
    expect(queryByTestId(fixture, 'other-import-bookmarks')).toBeUndefined();
    expect(queryByTestId(fixture, 'other-browsers-empty')).toBeDefined();
  });

  it('lists the browsers found, with Safari’s way round', (): void => {
    const list: string = queryByTestId(fixture, 'other-browsers')?.textContent ?? '';
    expect(list).toContain('Google Chrome');
    expect(list).toContain('Ada');
    expect(list).toContain('File › Export');
    expect(queryByTestId(fixture, 'other-import-safari')).toBeUndefined();
  });

  it('imports what was chosen, and says what it brought', async (): Promise<void> => {
    queryByTestId(fixture, 'other-import-history')?.click();
    await settle();
    queryByTestId(fixture, 'other-import-chrome/Default')?.click();
    await settle();
    expect(bridge.browser.otherBrowserImports).toEqual([{ id: 'chrome/Default', bookmarks: true, history: false }]);
    expect(queryByTestId(fixture, 'other-import-result')?.textContent).toContain('Imported 2 bookmarks');
  });

  it('says what was left out on purpose', async (): Promise<void> => {
    bridge.browser.otherBrowserResult = {
      bookmarks: 4,
      skippedBookmarks: 1,
      visits: 0,
      note: '2 unpinned tabs were left out, as Arc clears them by itself.',
    };
    queryByTestId(fixture, 'other-import-chrome/Default')?.click();
    await settle();
    expect(queryByTestId(fixture, 'other-import-result')?.textContent).toContain(
      'Imported 4 bookmarks (1 you had already) and 0 visits from Google Chrome. 2 unpinned tabs were left out',
    );
  });
});
