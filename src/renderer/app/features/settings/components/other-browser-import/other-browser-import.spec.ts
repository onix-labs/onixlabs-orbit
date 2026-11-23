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
});
