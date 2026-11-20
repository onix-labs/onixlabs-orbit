import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import type { DockAppState } from '@shared/dock/dock-app-state';
import { beforeEach, describe, expect, it } from 'vitest';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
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

  it('switches to app mode and back with its one button', async (): Promise<void> => {
    const router: Router = TestBed.inject(Router);
    await router.navigateByUrl('/browser');
    queryByTestId(fixture, 'dock-mode')?.click();
    await fixture.whenStable();
    expect(router.url).toBe(`/apps/${whatsApp.id}`);
    expect(queryByTestId(fixture, 'dock-mode')?.getAttribute('aria-pressed')).toBe('true');

    queryByTestId(fixture, 'dock-mode')?.click();
    await fixture.whenStable();
    expect(router.url).toBe('/browser');
  });

  it('switches mode with Shift-Command-M', async (): Promise<void> => {
    const router: Router = TestBed.inject(Router);
    await router.navigateByUrl('/browser');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'M', metaKey: true, shiftKey: true }));
    await fixture.whenStable();
    expect(TestBed.inject(DockStore).isAppMode()).toBe(true);
  });
});
