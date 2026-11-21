import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { NeoImportStatus } from '@shared/browser/neo-import-status';
import type { DockAppState } from '@shared/dock/dock-app-state';
import { beforeEach, describe, expect, it } from 'vitest';

import { flushAsync } from '../../../../../../testing/flush-async';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { NeoImport } from './neo-import';

describe('NeoImport', (): void => {
  let bridge: PreviewOrbitBridge;
  let fixture: ComponentFixture<NeoImport>;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: bridge }] });
    fixture = TestBed.createComponent(NeoImport);
    await fixture.whenStable();
  });

  async function press(testId: string): Promise<void> {
    queryByTestId(fixture, testId)?.click();
    await flushAsync();
    await fixture.whenStable();
  }

  it('says what it imported, and offers Neo’s docked apps to dock', async (): Promise<void> => {
    await press('import-from-neo');
    expect(bridge.browser.neoImports).toEqual([{ chooseFolder: false }]);
    expect(queryByTestId(fixture, 'neo-import-result')?.textContent).toContain('Imported 3 bookmarks and 12 visits');
    expect(queryByTestId(fixture, 'neo-import-result')?.textContent).toContain('so left out: 0 bookmarks, 1 visit');
    await press('dock-neo-apps');
    const apps: ReadonlyArray<DockAppState> = (await bridge.dock.getState()).apps;
    expect(apps.map((app: DockAppState): string => app.homeUrl)).toEqual(['https://chat.example/']);
    expect(queryByTestId(fixture, 'neo-dock-candidates')).toBeUndefined();
  });

  it('offers no app that is already docked', async (): Promise<void> => {
    await bridge.dock.addApp({ name: 'Chat', homeUrl: 'https://chat.example/', copyBrowserSignIn: false });
    await press('import-from-neo');
    expect(queryByTestId(fixture, 'neo-dock-candidates')).toBeUndefined();
  });

  it('asks for another folder when Neo’s data isn’t found', async (): Promise<void> => {
    bridge.browser.neoResult = { ...bridge.browser.neoResult, status: NeoImportStatus.NotFound, dockedApps: [] };
    await press('import-from-neo');
    expect(queryByTestId(fixture, 'neo-import-result')?.textContent).toContain('Neo’s data isn’t in');
    await press('choose-neo-folder');
    expect(bridge.browser.neoImports).toEqual([{ chooseFolder: false }, { chooseFolder: true }]);
  });
});
