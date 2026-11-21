import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import type { TabState } from '@shared/browser/tab-state';
import { DockAppMenuCommand } from '@shared/dock/dock-app-menu-command';
import type { DockAppState } from '@shared/dock/dock-app-state';
import { beforeEach, describe, expect, it } from 'vitest';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { flushAsync } from '../../../../../../testing/flush-async';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { DockStore } from '../../services/dock-store';
import { DockStrip } from './dock-strip';

describe('DockStrip', (): void => {
  let bridge: PreviewOrbitBridge;
  let fixture: ComponentFixture<DockStrip>;
  let whatsApp: DockAppState;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    whatsApp = await bridge.dock.addApp({
      name: 'WhatsApp',
      homeUrl: 'https://web.whatsapp.com/',
      copyBrowserSignIn: false,
    });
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
    fixture = TestBed.createComponent(DockStrip);
    await fixture.whenStable();
    await fixture.whenStable();
  });

  it('shows each docked app with its unread count, named for screen readers', async (): Promise<void> => {
    bridge.dock.setUnread(whatsApp.id, 3);
    await fixture.whenStable();
    const link: HTMLElement | undefined = queryByTestId(fixture, 'dock-app-WhatsApp');
    expect(link?.getAttribute('aria-label')).toBe('WhatsApp, 3 unread');
    expect(queryByTestId(fixture, 'dock-unread')?.textContent).toBe('3');
  });

  it('switches mode with Shift-Command-M', async (): Promise<void> => {
    const router: Router = TestBed.inject(Router);
    await router.navigateByUrl('/browser');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'M', metaKey: true, shiftKey: true }));
    await fixture.whenStable();
    expect(TestBed.inject(DockStore).isAppMode()).toBe(true);
  });

  it('reloads an app, or takes it home, from its menu', async (): Promise<void> => {
    bridge.dock.menuAnswer = DockAppMenuCommand.Reload;
    queryByTestId(fixture, 'dock-app-WhatsApp')?.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true }));
    await flushAsync();
    bridge.dock.menuAnswer = DockAppMenuCommand.Home;
    queryByTestId(fixture, 'dock-app-WhatsApp')?.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true }));
    await flushAsync();
    expect(bridge.dock.commands).toEqual([`reload ${whatsApp.id}`, `home ${whatsApp.id}`]);
  });

  it('opens an app’s page in a browser tab, and shows the browser', async (): Promise<void> => {
    bridge.dock.menuAnswer = DockAppMenuCommand.OpenInBrowser;
    queryByTestId(fixture, 'dock-app-WhatsApp')?.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true }));
    await flushAsync();
    expect(TestBed.inject(Router).url).toBe('/browser');
    const tabs: ReadonlyArray<string> = (await bridge.browser.getState()).tabs.map((tab: TabState): string => tab.url);
    expect(tabs).toContain('https://web.whatsapp.com/');
  });
});
