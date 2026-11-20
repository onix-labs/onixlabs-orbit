import { computed, Injectable, signal, type Signal, type WritableSignal } from '@angular/core';
import type { BrowserState } from '@shared/browser/browser-state';
import type { PageBounds } from '@shared/browser/page-bounds';
import type { TabCommand } from '@shared/browser/tab-command';
import type { TabId } from '@shared/browser/tab-id';
import type { TabState } from '@shared/browser/tab-state';

import { OrbitBridge } from '../../../core/platform/orbit-bridge';

const emptyState: BrowserState = { tabs: [], activeTabId: undefined };

/**
 * This window's tabs, as the main process reports them. The main process owns the tabs; this store
 * only mirrors them and forwards what the user asks for.
 */
@Injectable()
export class BrowserStore {
  private readonly current: WritableSignal<BrowserState> = signal<BrowserState>(emptyState);
  private isStarted: boolean = false;

  public readonly tabs: Signal<ReadonlyArray<TabState>> = computed<ReadonlyArray<TabState>>(
    (): ReadonlyArray<TabState> => this.current().tabs,
  );
  public readonly activeTabId: Signal<TabId | undefined> = computed<TabId | undefined>(
    (): TabId | undefined => this.current().activeTabId,
  );
  public readonly activeTab: Signal<TabState | undefined> = computed<TabState | undefined>((): TabState | undefined =>
    this.current().tabs.find((tab: TabState): boolean => tab.id === this.activeTabId()),
  );

  public constructor(private readonly bridge: OrbitBridge) {}

  public async start(): Promise<void> {
    if (this.isStarted) {
      return;
    }
    this.isStarted = true;
    this.bridge.browser.onStateChanged((state: BrowserState): void => {
      this.current.set(state);
    });
    this.current.set(await this.bridge.browser.getState());
  }

  public async newTab(): Promise<void> {
    this.current.set(await this.bridge.browser.newTab({}));
  }

  public async close(tabId: TabId): Promise<void> {
    this.current.set(await this.bridge.browser.closeTab({ tabId }));
  }

  public async activate(tabId: TabId): Promise<void> {
    this.current.set(await this.bridge.browser.activateTab({ tabId }));
  }

  public async navigate(input: string): Promise<void> {
    const tabId: TabId | undefined = this.activeTabId();
    if (tabId !== undefined && input.trim() !== '') {
      this.current.set(await this.bridge.browser.navigate({ tabId, input }));
    }
  }

  public async run(command: TabCommand): Promise<void> {
    const tabId: TabId | undefined = this.activeTabId();
    if (tabId !== undefined) {
      this.current.set(await this.bridge.browser.runCommand({ tabId, command }));
    }
  }

  public async placePage(bounds: PageBounds): Promise<void> {
    await this.bridge.browser.setPageBounds(bounds);
  }
}
