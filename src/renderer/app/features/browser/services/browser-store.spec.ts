import { describe, expect, it } from 'vitest';

import { PreviewOrbitBridge } from '../../../core/platform/preview-orbit-bridge';
import { BrowserStore } from './browser-store';

describe('BrowserStore', (): void => {
  it('mirrors the window tabs once started', async (): Promise<void> => {
    const store: BrowserStore = new BrowserStore(new PreviewOrbitBridge());
    await store.start();
    expect(store.tabs()).toHaveLength(1);
    expect(store.activeTab()?.url).toBe('https://duckduckgo.com/');
  });

  it('navigates the active tab', async (): Promise<void> => {
    const store: BrowserStore = new BrowserStore(new PreviewOrbitBridge());
    await store.start();
    await store.navigate('onixlabs.io');
    expect(store.activeTab()?.url).toBe('https://onixlabs.io/');
  });

  it('opens and shows a new tab', async (): Promise<void> => {
    const store: BrowserStore = new BrowserStore(new PreviewOrbitBridge());
    await store.start();
    await store.newTab();
    expect(store.tabs()).toHaveLength(2);
    expect(store.activeTabId()).toBe(store.tabs()[1]?.id);
  });
});
