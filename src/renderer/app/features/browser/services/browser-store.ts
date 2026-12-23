import { computed, Injectable, type OnDestroy, signal, type Signal, type WritableSignal } from '@angular/core';
import type { BrowserProfile } from '@shared/browser/profiles/browser-profile';
import type { ProfilesState } from '@shared/browser/profiles/profiles-state';
import type { BrowserState } from '@shared/browser/browser-state';
import type { BrowserPreferences } from '@shared/browser/browser-preferences';
import type { ReaderStyle } from '@shared/browser/reader-style';
import type { PageArticle } from '@shared/web/page-article';
import type { TopSite } from '@shared/ipc/contracts/list-top-sites-contract';
import type { FindResult } from '@shared/browser/find-result';
import type { PageBounds } from '@shared/browser/page-bounds';
import type { ShellCommandEvent } from '@shared/browser/shell-command-event';
import type { TabCommand } from '@shared/browser/tab-command';
import type { TabId } from '@shared/browser/tab-id';
import type { TabListing } from '@shared/browser/tab-listing';
import type { WindowTabRequest } from '@shared/browser/window-tab-request';
import type { TabState } from '@shared/browser/tab-state';
import { unlockedWindow } from '@shared/browser/unlocked-window';
import type { WindowLock } from '@shared/browser/window-lock';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';
import type { PopupAnchor } from '@shared/popups/popup-anchor';
import type { Suggestion } from '@shared/popups/suggestion';

import { OrbitBridge } from '../../../core/platform/orbit-bridge';

const emptyState: BrowserState = {
  tabs: [],
  activeTabId: undefined,
  isPrivate: false,
  lock: unlockedWindow,
  canReopenClosedTab: false,
};

/**
 * This window's tabs, as the main process reports them, and what the application menu asks the
 * window to do. The main process owns the tabs; this store mirrors them and forwards what the user
 * asks for.
 */
@Injectable()
export class BrowserStore implements OnDestroy {
  private readonly current: WritableSignal<BrowserState> = signal<BrowserState>(emptyState);
  private readonly profiles: WritableSignal<ProfilesState | undefined> = signal<ProfilesState | undefined>(undefined);
  private readonly foundResult: WritableSignal<FindResult | undefined> = signal<FindResult | undefined>(undefined);
  // Every command and chosen suggestion is news, even one equal to the last.
  private readonly lastCommand: WritableSignal<ShellCommandEvent | undefined> = signal<ShellCommandEvent | undefined>(
    undefined,
    { equal: (): boolean => false },
  );
  private readonly lastSuggestion: WritableSignal<Suggestion | undefined> = signal<Suggestion | undefined>(undefined, {
    equal: (): boolean => false,
  });
  private readonly subscriptions: Array<Unsubscribe> = [];
  private isStarted: boolean = false;

  public readonly state: Signal<BrowserState> = this.current.asReadonly();
  public readonly tabs: Signal<ReadonlyArray<TabState>> = computed<ReadonlyArray<TabState>>(
    (): ReadonlyArray<TabState> => this.current().tabs,
  );
  public readonly activeTabId: Signal<TabId | undefined> = computed<TabId | undefined>(
    (): TabId | undefined => this.current().activeTabId,
  );
  public readonly activeTab: Signal<TabState | undefined> = computed<TabState | undefined>((): TabState | undefined =>
    this.current().tabs.find((tab: TabState): boolean => tab.id === this.activeTabId()),
  );
  public readonly isPrivate: Signal<boolean> = computed<boolean>((): boolean => this.current().isPrivate);
  /** The window's profile, once there is more than one to tell apart. */
  public readonly profile: Signal<BrowserProfile | undefined> = computed<BrowserProfile | undefined>(
    (): BrowserProfile | undefined => {
      const state: ProfilesState | undefined = this.profiles();
      return state === undefined || state.profiles.length < 2
        ? undefined
        : state.profiles.find((profile: BrowserProfile): boolean => profile.id === state.currentId);
    },
  );
  public readonly lock: Signal<WindowLock> = computed<WindowLock>((): WindowLock => this.current().lock);
  public readonly findResult: Signal<FindResult | undefined> = this.foundResult.asReadonly();
  public readonly command: Signal<ShellCommandEvent | undefined> = this.lastCommand.asReadonly();
  public readonly chosenSuggestion: Signal<Suggestion | undefined> = this.lastSuggestion.asReadonly();

  public constructor(private readonly bridge: OrbitBridge) {}

  public async start(): Promise<void> {
    if (this.isStarted) {
      return;
    }
    this.isStarted = true;
    this.subscriptions.push(
      this.bridge.browser.onStateChanged((state: BrowserState): void => {
        this.current.set(state);
      }),
      this.bridge.browser.onProfilesChanged((state: ProfilesState): void => {
        this.profiles.set(state);
      }),
      this.bridge.browser.onFindResult((result: FindResult): void => {
        this.foundResult.set(result);
      }),
      this.bridge.browser.onShellCommand((event: ShellCommandEvent): void => {
        this.lastCommand.set(event);
      }),
      this.bridge.browser.onSuggestionChosen((suggestion: Suggestion): void => {
        this.lastSuggestion.set(suggestion);
      }),
    );
    this.current.set(await this.bridge.browser.getState());
    this.profiles.set(await this.bridge.browser.listProfiles());
  }

  public ngOnDestroy(): void {
    for (const unsubscribe of this.subscriptions) {
      unsubscribe();
    }
  }

  public async newTab(input?: string): Promise<void> {
    this.current.set(await this.bridge.browser.newTab(input === undefined ? {} : { input }));
  }

  public async close(tabId: TabId): Promise<void> {
    this.current.set(await this.bridge.browser.closeTab({ tabId }));
  }

  /** Carries on to the active tab's site past its certificate error, as its error page allows. */
  public async proceedPastCertificate(): Promise<void> {
    const tabId: TabId | undefined = this.current().activeTabId;
    if (tabId !== undefined) {
      this.current.set(await this.bridge.browser.proceedPastCertificate({ tabId }));
    }
  }

  /** Every tab tab search finds among. */
  public async listEveryTab(): Promise<ReadonlyArray<TabListing>> {
    return this.bridge.browser.listEveryTab();
  }

  /** Shows a tab tab search found, in whichever window it is. */
  public async showTabAnywhere(request: WindowTabRequest): Promise<void> {
    await this.bridge.browser.showTabAnywhere(request);
  }

  public async activate(tabId: TabId): Promise<void> {
    this.current.set(await this.bridge.browser.activateTab({ tabId }));
  }

  /** Goes somewhere in the active tab. */
  public async navigate(input: string): Promise<void> {
    const tabId: TabId | undefined = this.activeTabId();
    if (tabId !== undefined && input.trim() !== '') {
      this.current.set(await this.bridge.browser.navigate({ tabId, input }));
    }
  }

  public async run(command: TabCommand): Promise<void> {
    const tabId: TabId | undefined = this.activeTabId();
    if (tabId !== undefined) {
      await this.runOn(tabId, command);
    }
  }

  public async runOn(tabId: TabId, command: TabCommand): Promise<void> {
    this.current.set(await this.bridge.browser.runCommand({ tabId, command }));
  }

  public async moveTab(tabId: TabId, index: number): Promise<void> {
    this.current.set(await this.bridge.browser.moveTab({ tabId, index }));
  }

  public async reopenClosedTab(): Promise<void> {
    this.current.set(await this.bridge.browser.reopenClosedTab());
  }

  public async placePage(bounds: PageBounds): Promise<void> {
    await this.bridge.browser.setPageBounds(bounds);
  }

  public async showTabMenu(tabId: TabId): Promise<void> {
    await this.bridge.browser.showTabMenu({ tabId });
  }

  /** Shows the address bar's right-click menu at the pointer. */
  public async showAddressMenu(hasSelection: boolean): Promise<void> {
    await this.bridge.browser.showAddressMenu({ hasSelection });
  }

  public async showBlockingMenu(anchor: PopupAnchor): Promise<void> {
    await this.bridge.browser.showBlockingMenu({ anchor });
  }

  public async showSiteMenu(anchor: PopupAnchor): Promise<void> {
    await this.bridge.browser.showSiteMenu({ anchor });
  }

  /** The pages visited most, for the new tab page. */
  public async topSites(): Promise<ReadonlyArray<TopSite>> {
    return this.bridge.browser.listTopSites();
  }

  /** Tabs dragged between windows: started here, dropped here from elsewhere, or dragged out. */
  public async startTabDrag(tabId: TabId): Promise<void> {
    await this.bridge.browser.startTabDrag({ tabId });
  }

  public async dropTab(tabId: TabId, index: number): Promise<void> {
    await this.bridge.browser.dropTab({ tabId, index });
  }

  public async dragTabOut(tabId: TabId, x: number, y: number): Promise<void> {
    await this.bridge.browser.dragTabOut({ tabId, x, y });
  }

  public async openDroppedFile(file: File): Promise<void> {
    await this.bridge.browser.openDroppedFile(file);
  }

  /** A tab's article, for reader view, or `null` when its page has none. */
  public async readArticle(tabId: TabId): Promise<PageArticle | null> {
    return this.bridge.browser.readArticle({ tabId });
  }

  /** How reader view shows articles. */
  public async readerStyle(): Promise<ReaderStyle> {
    return (await this.bridge.browser.getPreferences()).reader;
  }

  public async saveReaderStyle(style: ReaderStyle): Promise<void> {
    const preferences: BrowserPreferences = await this.bridge.browser.getPreferences();
    await this.bridge.browser.updatePreferences({ ...preferences, reader: style });
  }

  public async showBrowserMenu(anchor: PopupAnchor): Promise<void> {
    await this.bridge.browser.showBrowserMenu({ anchor });
  }

  public async showAllTabsMenu(anchor: PopupAnchor): Promise<void> {
    await this.bridge.browser.showAllTabsMenu({ anchor });
  }

  public async editBookmark(anchor: PopupAnchor): Promise<void> {
    const tabId: TabId | undefined = this.activeTabId();
    if (tabId !== undefined) {
      await this.bridge.browser.editTabBookmark({ tabId, anchor });
    }
  }

  public async setLock(lock: WindowLock): Promise<void> {
    this.current.set(await this.bridge.browser.setWindowLock(lock));
  }

  public async find(text: string, forward: boolean, findNext: boolean): Promise<void> {
    const tabId: TabId | undefined = this.activeTabId();
    if (tabId === undefined) {
      return;
    }
    if (text === '') {
      await this.stopFind();
      return;
    }
    await this.bridge.browser.find({ tabId, text, forward, findNext });
  }

  public async stopFind(): Promise<void> {
    const tabId: TabId | undefined = this.activeTabId();
    this.foundResult.set(undefined);
    if (tabId !== undefined) {
      await this.bridge.browser.stopFind({ tabId });
    }
  }

  public async suggest(input: string, anchor: PopupAnchor, selectedIndex: number): Promise<ReadonlyArray<Suggestion>> {
    return this.bridge.browser.suggest({ input, anchor, selectedIndex });
  }

  public async hideSuggestions(): Promise<void> {
    await this.bridge.browser.hideSuggestions();
  }

  public async openWindow(isPrivate: boolean): Promise<void> {
    await this.bridge.browser.openWindow({ isPrivate });
  }
}
