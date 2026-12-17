import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import type { DockAppState } from '@shared/dock/dock-app-state';
import { beforeEach, describe, expect, it } from 'vitest';

import { OrbitBridge } from '../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../core/platform/preview-orbit-bridge';
import { DockStore } from './dock-store';

describe('DockStore', (): void => {
  let bridge: PreviewOrbitBridge;
  let store: DockStore;
  let router: Router;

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
    store = TestBed.inject(DockStore);
    router = TestBed.inject(Router);
    await store.start();
  });

  async function dock(name: string): Promise<DockAppState> {
    return store.add({ name, homeUrl: `https://${name.toLowerCase()}.example/`, copyBrowserSignIn: false });
  }

  it('mirrors the dock, its unread counts and its total', async (): Promise<void> => {
    const whatsApp: DockAppState = await dock('WhatsApp');
    bridge.dock.setUnread(whatsApp.id, 4);
    expect(store.apps().map((app: DockAppState): string => app.name)).toEqual(['WhatsApp']);
    expect(store.totalUnread()).toBe(4);
  });

  it('shows a moved app in its new place before the main process answers', async (): Promise<void> => {
    const whatsApp: DockAppState = await dock('WhatsApp');
    await dock('Notion');
    await dock('Slack');
    const names: () => ReadonlyArray<string> = (): ReadonlyArray<string> =>
      store.apps().map((app: DockAppState): string => app.name);

    const moved: Promise<void> = store.move({ appId: whatsApp.id, toIndex: 2 });
    expect(names()).toEqual(['Notion', 'Slack', 'WhatsApp']);
    await moved;
    expect(names()).toEqual(['Notion', 'Slack', 'WhatsApp']);
  });

  it('switches from the browser to the app shown last, and back', async (): Promise<void> => {
    await dock('WhatsApp');
    const notion: DockAppState = await dock('Notion');
    await router.navigateByUrl('/browser');
    await store.toggleMode();
    expect(router.url).toBe(`/apps/${store.apps()[0]?.id ?? ''}`);
    expect(store.isAppMode()).toBe(true);

    await store.show(notion.id);
    await store.toggleMode();
    expect(router.url).toBe('/browser');
    expect(store.isAppMode()).toBe(false);

    await store.toggleMode();
    expect(router.url).toBe(`/apps/${notion.id}`);
  });

  it('opens the dock page to add one when there are no apps', async (): Promise<void> => {
    await router.navigateByUrl('/browser');
    await store.toggleMode();
    expect(router.url).toBe('/apps');
    expect(store.isAppMode()).toBe(false);
  });

  it('shows an app when the main process asks, as when its notification is clicked', async (): Promise<void> => {
    const whatsApp: DockAppState = await dock('WhatsApp');
    bridge.dock.request(whatsApp.id);
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 0);
    });
    expect(router.url).toBe(`/apps/${whatsApp.id}`);
  });

  it('offers the current tab for docking when it shows a web page', async (): Promise<void> => {
    await expect(store.currentTab()).resolves.toEqual({
      name: 'duckduckgo.com',
      url: 'https://duckduckgo.com/',
      iconUrl: undefined,
    });
  });
});
