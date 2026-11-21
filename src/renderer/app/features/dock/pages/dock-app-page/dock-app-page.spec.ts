import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { DockAppState } from '@shared/dock/dock-app-state';
import { beforeEach, describe, expect, it } from 'vitest';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { TitleStripSlot } from '../../../../shell/title-strip-slot';
import { hostElement } from '../../../../../../testing/host-element';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { DockAppPage } from './dock-app-page';

describe('DockAppPage', (): void => {
  let bridge: PreviewOrbitBridge;
  let app: DockAppState;

  async function render(appId: string): Promise<ComponentFixture<DockAppPage>> {
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: bridge }, provideRouter([])] });
    const fixture: ComponentFixture<DockAppPage> = TestBed.createComponent(DockAppPage);
    fixture.componentRef.setInput('appId', appId);
    await fixture.whenStable();
    await fixture.whenStable();
    await fixture.whenStable();
    return fixture;
  }

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    app = await bridge.dock.addApp({
      name: 'WhatsApp',
      homeUrl: 'https://web.whatsapp.com/',
      copyBrowserSignIn: false,
    });
  });

  it('shows the app page where the page area is', async (): Promise<void> => {
    const fixture: ComponentFixture<DockAppPage> = await render(app.id);
    expect(queryByTestId(fixture, 'dock-app-page')?.getAttribute('aria-label')).toBe('WhatsApp');
    expect(bridge.dock.lastBounds).toMatchObject({ appId: app.id, bounds: { isVisible: true } });
  });

  it('hides the app page when app mode ends', async (): Promise<void> => {
    const fixture: ComponentFixture<DockAppPage> = await render(app.id);
    fixture.destroy();
    expect(bridge.dock.lastBounds).toMatchObject({ appId: app.id, bounds: { isVisible: false } });
  });

  it('puts the app in the title strip as its only tab while it shows, and gives the strip back', async (): Promise<void> => {
    const fixture: ComponentFixture<DockAppPage> = await render(app.id);
    const slot: TitleStripSlot = TestBed.inject(TitleStripSlot);
    expect(slot.portal()).toBeDefined();
    fixture.destroy();
    expect(slot.portal()).toBeUndefined();
  });

  it('says so when the app is not in the dock', async (): Promise<void> => {
    const fixture: ComponentFixture<DockAppPage> = await render('00000000-0000-4000-8000-000000000999');
    expect(hostElement(fixture).textContent).toContain('This app is not in the dock');
  });
});
