import type { HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Badge } from '@pebble/components/badge/badge';
import { DialogHarness } from '@pebble/components/dialog-shell/testing/dialog-harness';
import type { TabId } from '@shared/browser/tab-id';
import type { DockAppState } from '@shared/dock/dock-app-state';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { OrbitBridge } from '../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../core/platform/preview-orbit-bridge';
import { DockDialogs } from './dock-dialogs';
import { DockStore } from './dock-store';

describe('DockDialogs', (): void => {
  let bridge: PreviewOrbitBridge;
  let router: Router;
  let loader: HarnessLoader;

  // The dialogs load the first time they open (slowly, when the test run is cold), so the harness
  // waits for one to appear.
  async function openedDialog(): Promise<DialogHarness> {
    await vi.waitFor(
      (): void => {
        expect(document.querySelector('.cdk-dialog-container')).not.toBeNull();
      },
      { timeout: 10_000 },
    );
    return loader.getHarness(DialogHarness);
  }

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({
      providers: [
        { provide: OrbitBridge, useValue: bridge },
        provideRouter([
          { path: 'browser', children: [] },
          { path: 'apps', children: [] },
          { path: 'apps/:appId', children: [] },
        ]),
      ],
    });
    router = TestBed.inject(Router);
    await TestBed.inject(DockStore).start();
    await router.navigateByUrl('/browser');
    const fixture: ComponentFixture<Badge> = TestBed.createComponent(Badge);
    loader = TestbedHarnessEnvironment.documentRootLoader(fixture);
  });

  it('asks on the apps page, where no web page covers the dialog, and goes back when cancelled', async (): Promise<void> => {
    const added: Promise<DockAppState | undefined> = TestBed.inject(DockDialogs).add();
    const dialog: DialogHarness = await openedDialog();
    expect(router.url).toBe('/apps');
    await dialog.clickAction('Cancel');
    await expect(added).resolves.toBeUndefined();
    expect(router.url).toBe('/browser');
  });

  it('docks the current tab and shows the new app', async (): Promise<void> => {
    const added: Promise<DockAppState | undefined> = TestBed.inject(DockDialogs).add();
    await (await openedDialog()).clickAction('Add');
    const app: DockAppState | undefined = await added;
    expect(app?.homeUrl).toBe('https://duckduckgo.com/');
    expect(router.url).toBe(`/apps/${app?.id ?? ''}`);
  });

  it('offers the tab it was asked about, though another is shown', async (): Promise<void> => {
    const asked: TabId | undefined = (await bridge.browser.getState()).activeTabId;
    await bridge.browser.newTab({ input: 'https://example.com/' });
    const added: Promise<DockAppState | undefined> = TestBed.inject(DockDialogs).add(asked);
    await (await openedDialog()).clickAction('Add');
    expect((await added)?.homeUrl).toBe('https://duckduckgo.com/');
  });
});
