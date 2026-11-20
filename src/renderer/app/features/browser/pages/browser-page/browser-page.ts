import { ChangeDetectionStrategy, Component, DestroyRef, type OnInit, type Signal } from '@angular/core';
import type { PageBounds } from '@shared/browser/page-bounds';
import type { TabCommand } from '@shared/browser/tab-command';
import type { TabId } from '@shared/browser/tab-id';
import type { TabState } from '@shared/browser/tab-state';

import { AddressBar } from '../../components/address-bar/address-bar';
import { PageArea } from '../../components/page-area/page-area';
import { TabStrip } from '../../components/tab-strip/tab-strip';
import { BrowserStore } from '../../services/browser-store';

/**
 * The browser: the window's tabs, the address bar and the page.
 */
@Component({
  selector: 'app-browser-page',
  imports: [AddressBar, PageArea, TabStrip],
  templateUrl: './browser-page.html',
  styleUrl: './browser-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BrowserPage implements OnInit {
  protected readonly tabs: Signal<ReadonlyArray<TabState>>;
  protected readonly activeTabId: Signal<TabId | undefined>;
  protected readonly activeTab: Signal<TabState | undefined>;

  public constructor(
    private readonly store: BrowserStore,
    destroyRef: DestroyRef,
  ) {
    this.tabs = store.tabs;
    this.activeTabId = store.activeTabId;
    this.activeTab = store.activeTab;
    // Pages are drawn over the window, so they must be hidden explicitly when the browser goes.
    destroyRef.onDestroy((): void => {
      void store.placePage({ x: 0, y: 0, width: 0, height: 0, isVisible: false });
    });
  }

  public ngOnInit(): void {
    void this.store.start();
  }

  protected async activate(tabId: TabId): Promise<void> {
    await this.store.activate(tabId);
  }

  protected async close(tabId: TabId): Promise<void> {
    await this.store.close(tabId);
  }

  protected async newTab(): Promise<void> {
    await this.store.newTab();
  }

  protected async navigate(input: string): Promise<void> {
    await this.store.navigate(input);
  }

  protected async run(command: TabCommand): Promise<void> {
    await this.store.run(command);
  }

  protected async placePage(bounds: PageBounds): Promise<void> {
    await this.store.placePage(bounds);
  }
}
