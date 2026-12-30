import { TemplatePortal } from '@angular/cdk/portal';
import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  type OnInit,
  type Signal,
  signal,
  type TemplateRef,
  untracked,
  viewChild,
  ViewContainerRef,
  type WritableSignal,
} from '@angular/core';
import { SplitPane } from '@pebble/components/split-pane/split-pane';
import { PebbleDialog } from '@pebble/services/pebble-dialog';
import type { DialogRef } from '@angular/cdk/dialog';
import { firstValueFrom } from 'rxjs';
import type { BrowserProfile } from '@shared/browser/profiles/browser-profile';
import type { TabListing } from '@shared/browser/tab-listing';
import type { WindowTabRequest } from '@shared/browser/window-tab-request';
import { TabSearchDialog } from '../../components/tab-search/tab-search-dialog';
import type { Bookmarks } from '@shared/browser/bookmarks';
import type { BrowserLayout } from '@shared/browser/browser-layout';
import type { FindResult } from '@shared/browser/find-result';
import { InternalPage } from '@shared/browser/internal-page';
import type { PageBounds } from '@shared/browser/page-bounds';
import { ShellCommand } from '@shared/browser/shell-command';
import { SidePanelWidths } from '@shared/browser/side-panel-widths';
import type { ShellCommandEvent } from '@shared/browser/shell-command-event';
import { TabCommand } from '@shared/browser/tab-command';
import type { TabId } from '@shared/browser/tab-id';
import type { TabState } from '@shared/browser/tab-state';
import type { WindowLock } from '@shared/browser/window-lock';
import type { PopupAnchor } from '@shared/popups/popup-anchor';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { AttachedItem } from '@shared/ai/attached-item';

import { OpenOverlays } from '../../../../shared/overlays/open-overlays';
import { AssistantPanelRequests } from '../../../../shared/parts/assistant-panel-requests';
import { TitleStripSlot } from '../../../../shell/title-strip-slot';
import { DockDialogs } from '../../../dock/services/dock-dialogs';
import type { BookmarkAction } from '../../components/bookmark-tree/bookmark-action';
import { BookmarkActionKind } from '../../components/bookmark-tree/bookmark-action-kind';
import { AddressBar } from '../../components/address-bar/address-bar';
import { BookmarksPage } from '../../components/bookmarks-page/bookmarks-page';
import { ErrorPage } from '../../components/error-page/error-page';
import { FindBar } from '../../components/find-bar/find-bar';
import type { FindQuery } from '../../components/find-bar/find-query';
import { HistoryPage } from '../../components/history-page/history-page';
import { NewTabPage } from '../../components/new-tab-page/new-tab-page';
import { ImportOffer } from '../../components/import-offer/import-offer';
import { ReaderView } from '../../components/reader-view/reader-view';
import type { PageArticle } from '@shared/web/page-article';
import type { TabDragOut, TabDrop } from '@shared/browser/tab-drag';
import type { TopSite } from '@shared/ipc/contracts/list-top-sites-contract';
import type { ReaderStyle } from '@shared/browser/reader-style';
import { defaultBrowserPreferences } from '@shared/browser/default-browser-preferences';
import { PageArea } from '../../components/page-area/page-area';
import { PermissionsPage } from '../../components/permissions-page/permissions-page';
import { SidePanel } from '../../components/side-panel/side-panel';
import type { TabMove } from '../../components/tab-strip/tab-move';
import { TabStrip } from '../../components/tab-strip/tab-strip';
import { BookmarksState } from '../../services/bookmarks-state';
import { BrowserLayoutState } from '../../services/browser-layout-state';
import { BrowserStore } from '../../services/browser-store';
import { attachedPage } from '../../services/attached-page';
import { containsBookmark } from '../../services/contains-bookmark';
import { translationQuestion } from '../../services/translation-question';

const hiddenBounds: PageBounds = { x: 0, y: 0, width: 0, height: 0, isVisible: false };

/**
 * The browser: the window's tabs (in the title strip), the address bar, the side
 * panel (resizable; its width and folded sections are kept), the find bar and the page. The page itself is drawn by the main process over the page
 * area; Orbit's own pages (new tab, history, bookmarks, site permissions) and error pages are drawn
 * here, in the page's place, while the main process keeps the web page hidden. The page is hidden too
 * while one of the window's overlays is open (the downloads popover, a dialog), since pages draw over
 * everything.
 */
@Component({
  selector: 'app-browser-page',
  imports: [
    NgTemplateOutlet,
    SplitPane,
    AddressBar,
    BookmarksPage,
    ErrorPage,
    FindBar,
    HistoryPage,
    NewTabPage,
    ImportOffer,
    ReaderView,
    PageArea,
    PermissionsPage,
    SidePanel,
    TabStrip,
  ],
  templateUrl: './browser-page.html',
  styleUrl: './browser-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BrowserPage implements OnInit {
  protected readonly pages: typeof InternalPage = InternalPage;
  protected readonly commands: typeof TabCommand = TabCommand;
  protected readonly tabs: Signal<ReadonlyArray<TabState>>;
  protected readonly activeTabId: Signal<TabId | undefined>;
  protected readonly activeTab: Signal<TabState | undefined>;
  protected readonly isPrivate: Signal<boolean>;
  protected readonly profile: Signal<BrowserProfile | undefined>;
  protected readonly lock: Signal<WindowLock>;
  protected readonly findResult: Signal<FindResult | undefined>;
  protected readonly bookmarks: Signal<Bookmarks>;
  protected readonly siteIcons: Signal<ReadonlyMap<string, string>>;
  protected readonly isBookmarked: Signal<boolean>;
  protected readonly isSidePanelOpen: WritableSignal<boolean> = signal<boolean>(false);
  protected readonly layout: Signal<BrowserLayout>;
  protected readonly defaultPanelWidth: number = SidePanelWidths.Default;
  protected readonly narrowestPanel: number = SidePanelWidths.Narrowest;
  protected readonly widestPanel: number = SidePanelWidths.Widest;
  protected readonly isFindOpen: WritableSignal<boolean> = signal<boolean>(false);
  protected readonly topSites: WritableSignal<ReadonlyArray<TopSite>> = signal<ReadonlyArray<TopSite>>([]);
  protected readonly readerStyle: WritableSignal<ReaderStyle> = signal<ReaderStyle>(defaultBrowserPreferences.reader);
  /** The article reader view shows, for the tab and address it was read from. */
  private readonly reader: WritableSignal<ReaderArticle | undefined> = signal<ReaderArticle | undefined>(undefined);
  /** Reader view, while its tab is the one showing and still at the article's address. */
  protected readonly readerShown: Signal<ReaderArticle | undefined> = computed<ReaderArticle | undefined>(
    (): ReaderArticle | undefined => {
      const reading: ReaderArticle | undefined = this.reader();
      const tab: TabState | undefined = this.activeTab();
      return reading !== undefined && tab?.id === reading.tabId && tab.url === reading.url ? reading : undefined;
    },
  );
  private readonly titleTabs: Signal<TemplateRef<unknown> | undefined> = viewChild<TemplateRef<unknown>>('titleTabs');
  private readonly findBar: Signal<FindBar | undefined> = viewChild(FindBar);
  private lastBounds: PageBounds | undefined = undefined;

  public constructor(
    private readonly store: BrowserStore,
    private readonly bookmarksState: BookmarksState,
    private readonly layoutState: BrowserLayoutState,
    private readonly overlays: OpenOverlays,
    private readonly dialogs: PebbleDialog,
    private readonly assistant: AssistantPanelRequests,
    private readonly dock: DockDialogs,
    titleStrip: TitleStripSlot,
    viewContainer: ViewContainerRef,
    destroyRef: DestroyRef,
  ) {
    this.tabs = store.tabs;
    this.activeTabId = store.activeTabId;
    this.activeTab = store.activeTab;
    this.isPrivate = store.isPrivate;
    this.profile = store.profile;
    this.lock = store.lock;
    this.findResult = store.findResult;
    this.bookmarks = bookmarksState.bookmarks;
    this.siteIcons = bookmarksState.siteIcons;
    this.layout = layoutState.layout;
    this.isBookmarked = computed<boolean>((): boolean => {
      const tab: TabState | undefined = store.activeTab();
      return tab !== undefined && containsBookmark(bookmarksState.bookmarks(), tab.url);
    });
    // The tabs live in the window's title strip while the browser shows, as in other browsers.
    let portal: TemplatePortal | undefined = undefined;
    afterNextRender((): void => {
      const template: TemplateRef<unknown> | undefined = this.titleTabs();
      if (template !== undefined) {
        portal = new TemplatePortal(template, viewContainer);
        titleStrip.claim(portal);
      }
    });
    destroyRef.onDestroy((): void => {
      if (portal !== undefined) {
        titleStrip.release(portal);
      }
      // Pages are drawn over the window, so they must be hidden explicitly when the browser goes.
      void store.placePage(hiddenBounds);
    });
    effect((): void => {
      // Each new tab page shows the pages visited most, as they are now.
      if (this.activeTab()?.internalPage === InternalPage.NewTab) {
        untracked((): void => {
          void this.store.topSites().then((sites: ReadonlyArray<TopSite>): void => {
            this.topSites.set(sites);
          });
        });
      }
    });
    effect((): void => {
      // Leaving the article (another tab, another page) puts the page back.
      this.readerShown();
      untracked((): void => {
        this.showPage(this.overlays.isOpen());
      });
    });
    effect((): void => {
      const isCovered: boolean = overlays.isOpen();
      untracked((): void => {
        this.showPage(isCovered);
      });
    });
    // The last command is kept, so one sent before this page was made (while another part showed)
    // was for the page before; acting on it again would, say, translate the page a second time.
    const handled: ShellCommandEvent | undefined = store.command();
    effect((): void => {
      const event: ShellCommandEvent | undefined = store.command();
      if (event !== undefined && event !== handled) {
        // Untracked, or the state a command reads (whether the find bar is open) would re-run the
        // last command whenever it changes: closing the find bar would open it again.
        untracked((): void => {
          this.onCommand(event);
        });
      }
    });
  }

  public ngOnInit(): void {
    void this.store.start();
    void this.bookmarksState.start();
    void this.layoutState.start();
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

  protected async proceedPastCertificate(): Promise<void> {
    await this.store.proceedPastCertificate();
  }

  protected placePage(bounds: PageBounds): void {
    this.lastBounds = bounds;
    this.showPage(this.overlays.isOpen());
  }

  protected async showTabMenu(tabId: TabId): Promise<void> {
    await this.store.showTabMenu(tabId);
  }

  protected async toggleMute(tab: TabState): Promise<void> {
    await this.store.runOn(tab.id, tab.isMuted ? TabCommand.Unmute : TabCommand.Mute);
  }

  protected async openDropped(url: string): Promise<void> {
    await this.store.newTab(url);
  }

  protected async openDroppedFile(file: File): Promise<void> {
    await this.store.openDroppedFile(file);
  }

  protected async startTabDrag(tabId: TabId): Promise<void> {
    await this.store.startTabDrag(tabId);
  }

  protected async takeTab(drop: TabDrop): Promise<void> {
    await this.store.dropTab(drop.tabId, drop.index);
  }

  protected async dragTabOut(out: TabDragOut): Promise<void> {
    await this.store.dragTabOut(out.tabId, out.x, out.y);
  }

  protected async moveTab(move: TabMove): Promise<void> {
    await this.store.moveTab(move.tabId, move.index);
  }

  protected async showAllTabs(anchor: PopupAnchor): Promise<void> {
    await this.store.showAllTabsMenu(anchor);
  }

  protected async openShield(anchor: PopupAnchor): Promise<void> {
    await this.store.showBlockingMenu(anchor);
  }

  protected async openSiteMenu(anchor: PopupAnchor): Promise<void> {
    await this.store.showSiteMenu(anchor);
  }

  protected async openMenu(anchor: PopupAnchor): Promise<void> {
    await this.store.showBrowserMenu(anchor);
  }

  protected async runBookmarkAction(action: BookmarkAction): Promise<void> {
    switch (action.kind) {
      case BookmarkActionKind.Open:
        if (action.url !== undefined) {
          await this.store.navigate(action.url);
        }
        return;
      case BookmarkActionKind.OpenInNewTab:
        if (action.url !== undefined) {
          await this.store.newTab(action.url);
        }
        return;
      case BookmarkActionKind.Update:
        if (action.id !== undefined && action.title !== undefined) {
          await this.bookmarksState.rename(action.id, action.title, action.url);
        }
        return;
      case BookmarkActionKind.Move:
        if (action.id !== undefined && action.parentId !== undefined && action.index !== undefined) {
          await this.bookmarksState.move(action.id, action.parentId, action.index);
        }
        return;
      case BookmarkActionKind.Remove:
        if (action.id !== undefined) {
          await this.bookmarksState.remove(action.id);
        }
        return;
      case BookmarkActionKind.AddFolder:
        if (action.parentId !== undefined && action.title !== undefined) {
          await this.bookmarksState.addFolder(action.parentId, action.title);
        }
        return;
    }
  }

  protected async editBookmark(anchor: PopupAnchor): Promise<void> {
    await this.store.editBookmark(anchor);
  }

  protected resizePanel(sizes: ReadonlyArray<number>): void {
    const width: number | undefined = sizes[0];
    if (width !== undefined) {
      this.layoutState.update({ sidePanelWidth: width });
    }
  }

  protected foldSection(change: Partial<BrowserLayout>): void {
    this.layoutState.update(change);
  }

  protected toggleSidePanel(): void {
    if (!this.lock().lockLayout) {
      this.isSidePanelOpen.set(!this.isSidePanelOpen());
    }
  }

  protected async find(query: FindQuery): Promise<void> {
    await this.store.find(query.text, query.forward, query.findNext);
  }

  protected async closeFind(): Promise<void> {
    this.isFindOpen.set(false);
    await this.store.stopFind();
  }

  // Tab search, over the page (which steps aside while a dialog is open).
  private async searchTabs(): Promise<void> {
    const tabs: ReadonlyArray<TabListing> = await this.store.listEveryTab();
    const ref: DialogRef<WindowTabRequest, TabSearchDialog> = this.dialogs.open<
      WindowTabRequest,
      ReadonlyArray<TabListing>,
      TabSearchDialog
    >(TabSearchDialog, { data: tabs, label: 'Search tabs', width: '36rem' });
    const chosen: WindowTabRequest | undefined = await firstValueFrom(ref.closed);
    if (chosen !== undefined) {
      await this.store.showTabAnywhere(chosen);
    }
  }

  /** Reader view on for the active tab's article, or off again. */
  protected async toggleReader(): Promise<void> {
    if (this.readerShown() !== undefined) {
      this.closeReader();
      return;
    }
    const tab: TabState | undefined = this.activeTab();
    if (tab === undefined) {
      return;
    }
    const [article, style] = await Promise.all([this.store.readArticle(tab.id), this.store.readerStyle()]);
    this.readerStyle.set(style);
    if (article !== null) {
      this.reader.set({ tabId: tab.id, url: tab.url, host: hostOf(tab.url), article });
      this.showPage(this.overlays.isOpen());
    }
  }

  /**
   * Translate Page (from the browser's menu, the page's menu or reader view): Orbit has no translator
   * of its own, so the page goes to the browser agent, through the AI service the user connected,
   * with a question asking for it in their language, sent at once. The page is read and fenced as
   * untrusted like any attached page, so it can only be read, never acted on unasked. It opens in
   * the assistant's panel beside the page, so the page and its translation sit together; with no AI
   * set up, the panel says how to set one up and keeps the question in the box.
   */
  protected translatePage(): void {
    const page: AttachedItem | undefined = attachedPage(this.activeTab());
    if (page !== undefined) {
      this.assistant.ask(OrbitPartName.Browser, page, { text: translationQuestion(navigator.language), send: true });
    }
  }

  protected closeReader(): void {
    this.reader.set(undefined);
    this.showPage(this.overlays.isOpen());
  }

  protected async setReaderStyle(style: ReaderStyle): Promise<void> {
    this.readerStyle.set(style);
    await this.store.saveReaderStyle(style);
  }

  private showPage(isCovered: boolean): void {
    if (this.lastBounds !== undefined) {
      // Reader view draws the article in the page's place.
      const isReading: boolean = this.readerShown() !== undefined;
      void this.store.placePage(isCovered || isReading ? hiddenBounds : this.lastBounds);
    }
  }

  private onCommand({ command, tabId }: ShellCommandEvent): void {
    switch (command) {
      case ShellCommand.Find:
        if (this.isFindOpen()) {
          this.findBar()?.focus();
        } else {
          this.isFindOpen.set(true);
        }
        return;
      case ShellCommand.FindNext:
      case ShellCommand.FindPrevious:
        this.isFindOpen.set(true);
        this.findBar()?.step(command === ShellCommand.FindNext);
        return;
      case ShellCommand.ToggleSidePanel:
        this.toggleSidePanel();
        return;
      case ShellCommand.SearchTabs:
        void this.searchTabs();
        return;
      case ShellCommand.TranslatePage:
        this.translatePage();
        return;
      case ShellCommand.DockTab:
        void this.dock.add(tabId);
        return;
      case ShellCommand.FocusAddress:
        return;
    }
  }
}

/** An article shown in reader view, and where it came from. */
interface ReaderArticle {
  readonly tabId: TabId;
  readonly url: string;
  readonly host: string;
  readonly article: PageArticle;
}

// The site's name for the article's header.
function hostOf(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return '';
  }
}
