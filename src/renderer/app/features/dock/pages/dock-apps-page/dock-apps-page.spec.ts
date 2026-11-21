import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { DockAppState } from '@shared/dock/dock-app-state';
import { beforeEach, describe, expect, it } from 'vitest';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { hostElement } from '../../../../../../testing/host-element';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { DockAppsPage } from './dock-apps-page';

describe('DockAppsPage', (): void => {
  let bridge: PreviewOrbitBridge;

  async function render(): Promise<ComponentFixture<DockAppsPage>> {
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: bridge }, provideRouter([])] });
    const fixture: ComponentFixture<DockAppsPage> = TestBed.createComponent(DockAppsPage);
    await fixture.whenStable();
    await fixture.whenStable();
    return fixture;
  }

  function rowNames(fixture: ComponentFixture<DockAppsPage>): ReadonlyArray<string> {
    return [...hostElement(fixture).querySelectorAll('.apps__name')].map(
      (element: Element): string => element.textContent,
    );
  }

  beforeEach((): void => {
    bridge = new PreviewOrbitBridge();
  });

  it('offers to add an app when there are none', async (): Promise<void> => {
    const fixture: ComponentFixture<DockAppsPage> = await render();
    expect(hostElement(fixture).textContent).toContain('No apps yet');
  });

  it('lists the apps in dock order and moves one down from its grip', async (): Promise<void> => {
    await bridge.dock.addApp({ name: 'WhatsApp', homeUrl: 'https://web.whatsapp.com/', copyBrowserSignIn: false });
    await bridge.dock.addApp({ name: 'Notion', homeUrl: 'https://www.notion.so/', copyBrowserSignIn: false });
    const fixture: ComponentFixture<DockAppsPage> = await render();
    expect(rowNames(fixture)).toEqual(['WhatsApp', 'Notion']);
    queryByTestId(fixture, 'dock-grip-WhatsApp')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
    await fixture.whenStable();
    expect(rowNames(fixture)).toEqual(['Notion', 'WhatsApp']);
  });

  it('leaves the first app where it is when moved up from its grip', async (): Promise<void> => {
    await bridge.dock.addApp({ name: 'WhatsApp', homeUrl: 'https://web.whatsapp.com/', copyBrowserSignIn: false });
    await bridge.dock.addApp({ name: 'Notion', homeUrl: 'https://www.notion.so/', copyBrowserSignIn: false });
    const fixture: ComponentFixture<DockAppsPage> = await render();
    queryByTestId(fixture, 'dock-grip-WhatsApp')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }));
    await fixture.whenStable();
    expect(rowNames(fixture)).toEqual(['WhatsApp', 'Notion']);
  });

  it('puts the grip after the remove button', async (): Promise<void> => {
    await bridge.dock.addApp({ name: 'WhatsApp', homeUrl: 'https://web.whatsapp.com/', copyBrowserSignIn: false });
    const fixture: ComponentFixture<DockAppsPage> = await render();
    expect(queryByTestId(fixture, 'dock-remove-WhatsApp')?.nextElementSibling).toBe(
      queryByTestId(fixture, 'dock-grip-WhatsApp'),
    );
  });

  it('mutes an app', async (): Promise<void> => {
    await bridge.dock.addApp({ name: 'WhatsApp', homeUrl: 'https://web.whatsapp.com/', copyBrowserSignIn: false });
    const fixture: ComponentFixture<DockAppsPage> = await render();
    queryByTestId(fixture, 'dock-mute-WhatsApp')?.click();
    await fixture.whenStable();
    const apps: ReadonlyArray<DockAppState> = (await bridge.dock.getState()).apps;
    expect(apps[0]?.isMuted).toBe(true);
    expect(queryByTestId(fixture, 'dock-mute-WhatsApp')?.getAttribute('aria-pressed')).toBe('true');
  });
});
