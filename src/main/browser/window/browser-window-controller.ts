import { BookmarkFolderId } from '@shared/browser/bookmark-folder-id';
import type { BrowserProfile } from '@shared/browser/profiles/browser-profile';
import { profileOfMenuItem } from '../menus/profile-menu-item';
import type { BookmarkNode } from '@shared/browser/bookmark-node';
import type { BrowserState } from '@shared/browser/browser-state';
import { describeSitePermission } from '@shared/browser/describe-site-permission';
import { InternalPage } from '@shared/browser/internal-page';
import type { MediaAction } from '@shared/browser/media-action';
import type { PageBounds } from '@shared/browser/page-bounds';
import { PermissionDecision } from '@shared/browser/permission-decision';
import { ShellCommand } from '@shared/browser/shell-command';
import type { SitePermission } from '@shared/browser/site-permission';
import { TabCommand } from '@shared/browser/tab-command';
import type { TabId } from '@shared/browser/tab-id';
import type { TabState } from '@shared/browser/tab-state';
import type { WindowLock } from '@shared/browser/window-lock';
import { DialogButtonRole } from '@shared/popups/dialog-button-role';
import type { DialogField } from '@shared/popups/dialog-field';
import { DialogFieldKind } from '@shared/popups/dialog-field-kind';
import type { DialogOption } from '@shared/popups/dialog-option';
import type { DialogResult } from '@shared/popups/dialog-result';
import type { PopupAnchor } from '@shared/popups/popup-anchor';
import { PopupPlacement } from '@shared/popups/popup-placement';
import type { Suggestion } from '@shared/popups/suggestion';
import { SuggestionKind } from '@shared/popups/suggestion-kind';

import type { AppLinkAnswer } from '../app-links/app-link-answer';
import type { BlockingControls } from '../blocking/blocking-controls';
import { AddressMenuCommand } from '../menus/address-menu-command';
import { buildAddressMenu } from '../menus/build-address-menu';
import { FieldEdit } from './field-edit';
import { BlockingMenuCommand } from '../menus/blocking-menu-command';
import { MenuEntries } from '../menus/menu-entries';
import type { PromptOutcome } from '../page-prompts/prompt-outcome';
import type { SignInCredentials } from '../page-prompts/sign-in-credentials';
import { UnresponsiveChoice } from '../page-prompts/unresponsive-choice';
import type { BookmarkFolderOption } from '../bookmarks/bookmark-folder-option';
import { findBookmarkByUrl } from '../bookmarks/find-bookmark-by-url';
import { flattenBookmarkFolders } from '../bookmarks/flatten-bookmark-folders';
import { hostOf } from '../host-of';
import { isWebUrl } from '../is-web-url';
import { AppCommand } from '../menus/app-command';
import { BrowserMenuCommand } from '../menus/browser-menu-command';
import type { AllTabsChoice } from '../menus/all-tabs-choice';
import { AllTabsChoiceKind } from '../menus/all-tabs-choice-kind';
import { buildAllTabsMenu } from '../menus/build-all-tabs-menu';
import { buildBrowserMenu } from '../menus/build-browser-menu';
import { buildPageMenu } from '../menus/build-page-menu';
import { buildTabMenu } from '../menus/build-tab-menu';
import { mediaActionFor } from '../menus/media-action-for';
import { PageMenuCommand } from '../menus/page-menu-command';
import { readAllTabsChoice } from '../menus/read-all-tabs-choice';
import { spellingSuggestionIndex } from '../menus/spelling-suggestion-index';
import { TabMenuCommand } from '../menus/tab-menu-command';
import type { PageContextMenuRequest } from '../page-context-menu-request';
import type { PageView } from '../page-view';
import type { SavedPage } from '../actions/saved-page';
import type { ScreenSource } from '../permissions/screen-source';
import type { SavedTabs } from '../saved-tabs';
import type { BrowserWindowDependencies } from './browser-window-dependencies';
import type { SiteControls } from '../cookies/site-controls';
import { siteOf } from '../cookies/site-of';
import { SiteMenuCommand } from '../menus/site-menu-command';
import type { SavedLogin } from '@shared/browser/saved-login';
import type { SignInFieldBox } from '@shared/browser/sign-in-form-messages';
import { SaveLoginChoice, type SaveLoginQuestion } from '../passwords/password-prompter';

const zoomNoticeMs: number = 2500;
const passkeyNoticeMs: number = 12_000;
const keptNoticeMs: number = 4000;
const fullScreenNoticeMs: number = 3000;
const blockedPopupNoticeMs: number = 8000;
const fullScreenSettleMs: number = 800;
const statusInset: number = 4;
// Enough of a link to see where it goes; the rest is the page's to pad.
const appLinkShown: number = 160;
// As much of the clipboard as Paste and Go takes.
const pastedLength: number = 2048;

/**
 * One browser window: its tabs, its pop-ups and its lock, and every menu and prompt it shows over
 * its pages. The tabs themselves are the tab manager's; this is where the window's buttons, menus
 * and shortcuts turn into what they do.
 */
export class BrowserWindowController {
  private lock: WindowLock;
  private pageBounds: PageBounds = { x: 0, y: 0, width: 0, height: 0, isVisible: false };
  // The arrow keys move through the same suggestions, so they are not fetched again for them.
  private lastInput: string | undefined = undefined;
  private lastSuggestions: ReadonlyArray<Suggestion> = [];
  // Counts the times the suggestions were put away, so ones that arrive afterwards stay away.
  private suggestionsHidden: number = 0;

  public constructor(private readonly dependencies: BrowserWindowDependencies) {
    this.lock = dependencies.tabs.state.lock;
  }

  public get shellContentsId(): number {
    return this.dependencies.shell.contentsId;
  }

  /** The profile the window browses in. */
  public get profileId(): string {
    return this.dependencies.profileId;
  }

  public get isPrivate(): boolean {
    return this.dependencies.isPrivate;
  }

  public get tabs(): BrowserWindowDependencies['tabs'] {
    return this.dependencies.tabs;
  }

  public get popups(): BrowserWindowDependencies['popups'] {
    return this.dependencies.popups;
  }

  public get state(): BrowserState {
    return this.dependencies.tabs.state;
  }

  /** The window's tabs as a session keeps them. */
  public snapshot(): SavedTabs {
    return this.dependencies.tabs.snapshot();
  }

  public setBounds(bounds: PageBounds): BrowserState {
    this.pageBounds = bounds;
    if (!bounds.isVisible) {
      this.dependencies.popups.hideSuggestions();
      this.dependencies.popups.hideStatus();
    }
    return this.dependencies.tabs.setBounds(bounds);
  }

  public setLock(lock: WindowLock): BrowserState {
    this.lock = lock;
    this.dependencies.shell.setKeepOnTop(lock.keepOnTop);
    this.dependencies.shell.setPinnedInPlace(lock.pinInPlace);
    return this.dependencies.tabs.setLock(lock);
  }

  public async showTabMenu(tabId: TabId): Promise<void> {
    const tab: TabState | undefined = this.dependencies.tabs.tab(tabId);
    if (tab === undefined) {
      return;
    }
    const choice: string | undefined = await this.dependencies.popups.showMenuAtPointer(
      'Tab',
      buildTabMenu(tab, this.state, this.dependencies.platform, this.dependencies.commands.windowsToMoveTo(this)),
    );
    const windowId: number | undefined = moveTargetOf(choice);
    if (windowId !== undefined) {
      if (!this.lock.lockTabs) {
        this.dependencies.commands.moveTabToWindowId(tabId, windowId);
      }
      return;
    }
    await this.runTabMenu(tabId, choice);
  }

  public async showBrowserMenu(anchor: PopupAnchor): Promise<void> {
    const choice: string | undefined = await this.dependencies.popups.showMenu(
      anchor,
      PopupPlacement.BelowEnd,
      'Browser',
      buildBrowserMenu(this.state, this.dependencies.platform, this.otherProfiles()),
    );
    await this.runBrowserMenu(choice);
  }

  /**
   * Shows the shield's menu under its button: how many ads and trackers were blocked on the page,
   * and turning blocking off (or back on) for its site, which then reloads.
   * @param anchor The shield.
   */
  public async showBlockingMenu(anchor: PopupAnchor): Promise<void> {
    const tab: TabState | undefined = this.dependencies.tabs.activeTab;
    const host: string | undefined = tab === undefined || tab.internalPage !== undefined ? undefined : hostOf(tab.url);
    if (tab === undefined || host === undefined) {
      return;
    }
    const blocking: BlockingControls = this.dependencies.blocking;
    const isAllowed: boolean = blocking.isAllowedSite(host);
    const entries: MenuEntries = new MenuEntries();
    if (!blocking.isEnabled()) {
      entries.heading('Ad and tracker blocking is off in Settings');
    } else {
      entries
        .heading(isAllowed ? `Blocking is off on ${host}` : describeBlocked(tab.blockedCount))
        .item(
          BlockingMenuCommand.Toggle,
          isAllowed ? `Block Ads and Trackers on ${host}` : `Turn Off Blocking on ${host}`,
          { icon: isAllowed ? 'shield-check' : 'shield-slash' },
        );
    }
    const choice: string | undefined = await this.dependencies.popups.showMenu(
      anchor,
      PopupPlacement.BelowEnd,
      'Ad and tracker blocking',
      entries.build(),
    );
    if (choice === BlockingMenuCommand.Toggle) {
      await blocking.setAllowedSite(host, !isAllowed);
      this.dependencies.tabs.run(tab.id, TabCommand.Reload);
    }
  }

  /**
   * Shows the padlock's menu: whether the connection is secure, the site's cookies (and clearing
   * them with its stored data, which reloads it), other sites' cookies let through on it or not,
   * and Site Permissions.
   * @param anchor The padlock.
   */
  public async showSiteMenu(anchor: PopupAnchor): Promise<void> {
    const tab: TabState | undefined = this.dependencies.tabs.activeTab;
    const host: string | undefined = tab === undefined || tab.internalPage !== undefined ? undefined : hostOf(tab.url);
    const site: string | undefined = tab === undefined ? undefined : siteOf(tab.url);
    if (tab === undefined || host === undefined || site === undefined) {
      return;
    }
    const controls: SiteControls = this.dependencies.site;
    const cookies: number = await controls.countCookies(site);
    const isAllowed: boolean = controls.allowsThirdPartyCookies(host);
    const entries: MenuEntries = new MenuEntries()
      .heading(tab.url.startsWith('https:') ? 'Connection is secure' : 'Connection is not secure')
      .heading(cookies === 1 ? `1 cookie from ${site}` : `${String(cookies)} cookies from ${site}`);
    if (controls.isBlockingThirdPartyCookies() && controls.canChangeExceptions) {
      entries.item(
        SiteMenuCommand.ToggleCookies,
        isAllowed ? `Block Cookies from Other Sites on ${host}` : `Allow Cookies from Other Sites on ${host}`,
        { icon: 'cookie' },
      );
    }
    entries
      .item(SiteMenuCommand.ClearSiteData, `Clear Cookies and Site Data for ${site}…`, { icon: 'trash' })
      .item(SiteMenuCommand.Permissions, 'Site Permissions', { icon: 'adjustments-horizontal' });
    const choice: string | undefined = await this.dependencies.popups.showMenu(
      anchor,
      PopupPlacement.BelowStart,
      `About ${host}`,
      entries.build(),
    );
    switch (choice) {
      case SiteMenuCommand.ToggleCookies:
        await controls.setAllowsThirdPartyCookies(host, !isAllowed);
        this.dependencies.tabs.run(tab.id, TabCommand.Reload);
        return;
      case SiteMenuCommand.ClearSiteData:
        await this.clearSiteData(tab, site);
        return;
      case SiteMenuCommand.Permissions:
        this.dependencies.tabs.showInternal(InternalPage.Permissions);
        return;
      default:
        return;
    }
  }

  /**
   * Shows the list of the window's tabs under the chevron at the end of the tab strip. Closing a
   * tab there shows the list again, so several can be closed in a row.
   * @param anchor The chevron.
   */
  public async showAllTabsMenu(anchor: PopupAnchor): Promise<void> {
    const tabs: BrowserWindowDependencies['tabs'] = this.dependencies.tabs;
    for (;;) {
      const chosen: string | undefined = await this.dependencies.popups.showMenu(
        anchor,
        PopupPlacement.BelowEnd,
        'Tabs',
        buildAllTabsMenu(this.state),
      );
      const choice: AllTabsChoice | undefined = chosen === undefined ? undefined : readAllTabsChoice(chosen);
      if (choice?.kind === AllTabsChoiceKind.Show) {
        tabs.activate(choice.tabId);
        return;
      }
      if (choice === undefined || this.lock.lockTabs || tabs.tab(choice.tabId)?.isPinned !== false) {
        return;
      }
      // The list shows again once the tab has gone (its page may ask the user first).
      if (!(await tabs.closeConfirmed(choice.tabId))) {
        return;
      }
    }
  }

  public async showPageMenu(tabId: TabId, request: PageContextMenuRequest): Promise<void> {
    const anchor: PopupAnchor = {
      x: this.pageBounds.x + request.x,
      y: this.pageBounds.y + request.y,
      width: 0,
      height: 0,
    };
    const choice: string | undefined = await this.dependencies.popups.showMenu(
      anchor,
      PopupPlacement.Pointer,
      'Page',
      buildPageMenu(request, {
        isPackaged: this.dependencies.isPackaged,
        allowsDeveloperTools: this.dependencies.developerTools?.() === true,
        isPrivate: this.dependencies.isPrivate,
        platform: this.dependencies.platform,
      }),
    );
    this.runPageMenu(tabId, request, choice);
  }

  /**
   * Shows the address of the link under the pointer in a small pill over the bottom-left of the page,
   * as browsers do, or hides it. It is drawn in the status pop-up, as the page covers the window.
   * @param url The link's address, or `''` when the pointer left it.
   */
  public showLinkPreview(url: string): void {
    if (url === '' || !this.pageBounds.isVisible) {
      this.dependencies.popups.hideStatus();
      return;
    }
    this.dependencies.popups.showStatus(
      // Just inside the page's rounded corner.
      {
        x: this.pageBounds.x + statusInset,
        y: this.pageBounds.y + this.pageBounds.height - statusInset,
        width: 0,
        height: 0,
      },
      url,
    );
  }

  public async suggest(input: string, anchor: PopupAnchor, selectedIndex: number): Promise<ReadonlyArray<Suggestion>> {
    const hidden: number = this.suggestionsHidden;
    const suggestions: ReadonlyArray<Suggestion> =
      input === this.lastInput
        ? this.lastSuggestions
        : this.withOpenTabs(await this.dependencies.suggestions.suggest(input, this.dependencies.isPrivate));
    // The user went somewhere (or left the field) while these were on their way: show nothing.
    if (hidden !== this.suggestionsHidden) {
      return suggestions;
    }
    this.lastInput = input;
    this.lastSuggestions = suggestions;
    this.dependencies.popups.showSuggestions(anchor, suggestions, selectedIndex, (index: number): void => {
      const chosen: Suggestion | undefined = suggestions[index];
      if (chosen !== undefined) {
        this.dependencies.popups.hideSuggestions();
        this.dependencies.events.suggestionChosen(chosen);
      }
    });
    return suggestions;
  }

  /**
   * Shows the address bar's right-click menu at the pointer, and carries out what is chosen: the
   * editing commands on the field, or Paste and Go, which goes to what the clipboard holds (or
   * searches for it) in the tab showing.
   * @param hasSelection Whether text is selected in the field.
   */
  public async showAddressMenu(hasSelection: boolean): Promise<void> {
    const clipboardText: string = await this.dependencies.clipboard.readText();
    const choice: string | undefined = await this.dependencies.popups.showMenuAtPointer(
      'Address',
      buildAddressMenu(hasSelection, clipboardText, this.dependencies.platform),
    );
    switch (choice) {
      case AddressMenuCommand.Cut:
        this.dependencies.shell.edit(FieldEdit.Cut);
        return;
      case AddressMenuCommand.Copy:
        this.dependencies.shell.edit(FieldEdit.Copy);
        return;
      case AddressMenuCommand.Paste:
        this.dependencies.shell.edit(FieldEdit.Paste);
        return;
      case AddressMenuCommand.SelectAll:
        this.dependencies.shell.edit(FieldEdit.SelectAll);
        return;
      case AddressMenuCommand.PasteAndGo:
        this.pasteAndGo(clipboardText);
        return;
      default:
        return;
    }
  }

  // A suggested address already open in another of the window's tabs offers to switch to it.
  // What was typed itself (the first line) still goes where it says.
  private withOpenTabs(suggestions: ReadonlyArray<Suggestion>): ReadonlyArray<Suggestion> {
    const tabs: ReadonlyArray<TabState> = this.state.tabs;
    const active: TabId | undefined = this.state.activeTabId;
    return suggestions.map((suggestion: Suggestion, index: number): Suggestion => {
      const open: TabState | undefined =
        index === 0 || suggestion.kind === SuggestionKind.Search
          ? undefined
          : tabs.find((tab: TabState): boolean => tab.id !== active && tab.url === suggestion.url);
      return open === undefined
        ? suggestion
        : { kind: SuggestionKind.Tab, title: open.title, url: suggestion.url, tabId: open.id };
    });
  }

  public hideSuggestions(): void {
    this.suggestionsHidden++;
    this.lastInput = undefined;
    this.dependencies.popups.hideSuggestions();
  }

  /**
   * Bookmarks a tab's page (if it is not bookmarked yet) and shows its details, to rename it, file
   * it in a folder or remove it.
   * @param tabId The tab.
   * @param anchor The star the details open under.
   */
  public async editBookmark(tabId: TabId, anchor: PopupAnchor): Promise<void> {
    const tab: TabState | undefined = this.dependencies.tabs.tab(tabId);
    if (tab === undefined || tab.internalPage !== undefined || tab.error !== undefined) {
      return;
    }
    const store: BrowserWindowDependencies['bookmarks'] = this.dependencies.bookmarks;
    let bookmark: BookmarkNode | undefined = findBookmarkByUrl(store.bookmarks, tab.url);
    bookmark ??= findBookmarkByUrl(await store.add({ title: tab.title, url: tab.url }), tab.url);
    if (bookmark === undefined) {
      return;
    }
    const parent: string = this.parentOf(bookmark.id) ?? BookmarkFolderId.Root;
    const result: DialogResult | undefined = await this.dependencies.popups.showDialog(
      anchor,
      PopupPlacement.BelowEnd,
      {
        title: 'Bookmark',
        icon: 'star',
        fields: [
          { id: 'title', kind: DialogFieldKind.Text, label: 'Name', value: bookmark.title },
          {
            id: 'folder',
            kind: DialogFieldKind.Select,
            label: 'Folder',
            value: parent,
            options: flattenBookmarkFolders(store.bookmarks).map((folder: BookmarkFolderOption): DialogOption => ({
              value: folder.id,
              label: folder.label,
            })),
          },
        ],
        buttons: [
          { id: 'remove', label: 'Remove', role: DialogButtonRole.Destructive },
          { id: 'done', label: 'Done', role: DialogButtonRole.Primary },
        ],
      },
    );
    if (result?.buttonId === 'remove') {
      await store.remove(bookmark.id);
      return;
    }
    if (result?.buttonId === 'done') {
      const title: string = result.values['title'] ?? bookmark.title;
      if (title !== bookmark.title) {
        await store.update({ id: bookmark.id, title });
      }
      const folder: string | undefined = result.values['folder'];
      if (folder !== undefined && folder !== parent) {
        await store.move({ id: bookmark.id, parentId: folder, index: Number.MAX_SAFE_INTEGER });
      }
    }
  }

  /**
   * Asks whether a site may have permissions, over its page.
   * @param origin The site.
   * @param permissions What it asked for.
   * @returns Returns the answer, or `undefined` when the prompt was dismissed.
   */
  public async askPermission(
    origin: string,
    permissions: ReadonlyArray<SitePermission>,
  ): Promise<PermissionDecision | undefined> {
    const site: string = hostOf(origin) ?? origin;
    const result: DialogResult | undefined = await this.dependencies.popups.showDialog(
      this.pageTop(),
      PopupPlacement.BelowCenter,
      {
        title: `${site} wants to`,
        icon: 'shield-lock',
        message: permissions.map((permission: SitePermission): string => describeSitePermission(permission)).join('\n'),
        fields: [],
        buttons: [
          { id: PermissionDecision.Block, label: 'Block', role: DialogButtonRole.Secondary },
          { id: PermissionDecision.Allow, label: 'Allow', role: DialogButtonRole.Primary },
        ],
      },
    );
    switch (result?.buttonId) {
      case PermissionDecision.Allow:
        return PermissionDecision.Allow;
      case PermissionDecision.Block:
        return PermissionDecision.Block;
      default:
        return undefined;
    }
  }

  /**
   * Asks which screen or window a site may be shown, over its page.
   * @param site The site.
   * @param sources What could be shared; the first is offered.
   * @returns Returns the id of the source chosen, or `undefined` when the user shared nothing.
   */
  public async chooseScreen(site: string, sources: ReadonlyArray<ScreenSource>): Promise<string | undefined> {
    const result: DialogResult | undefined = await this.dependencies.popups.showDialog(
      this.pageTop(),
      PopupPlacement.BelowCenter,
      {
        title: `${site} wants to share your screen`,
        icon: 'monitor',
        message: 'Choose what it may see. It sees it until you stop sharing on the page.',
        fields: [
          {
            id: 'source',
            kind: DialogFieldKind.Select,
            label: 'Share',
            value: sources[0]?.id ?? '',
            options: sources.map((source: ScreenSource): DialogOption => ({ value: source.id, label: source.name })),
          },
        ],
        buttons: [
          { id: 'cancel', label: 'Cancel', role: DialogButtonRole.Cancel },
          { id: 'share', label: 'Share', role: DialogButtonRole.Primary },
        ],
      },
    );
    return result?.buttonId === 'share' ? result.values['source'] : undefined;
  }

  /**
   * Asks whether a site may share a screen or window, before the system's picker asks which.
   * @param site The site.
   * @returns Returns whether the user said it may.
   */
  public async confirmScreenShare(site: string): Promise<boolean> {
    const result: DialogResult | undefined = await this.dependencies.popups.showDialog(
      this.pageTop(),
      PopupPlacement.BelowCenter,
      {
        title: `${site} wants to share your screen`,
        icon: 'monitor',
        message: 'You choose what it may see next. It sees it until you stop sharing on the page.',
        fields: [],
        buttons: [
          { id: 'cancel', label: 'Cancel', role: DialogButtonRole.Cancel },
          { id: 'continue', label: 'Continue', role: DialogButtonRole.Primary },
        ],
      },
    );
    return result?.buttonId === 'continue';
  }

  /**
   * Whether a page is the one the window shows: its active tab while the browser shows, or the
   * docked app it shows in place of its tabs.
   * @param contentsId The page.
   */
  public isShowingPage(contentsId: number): boolean {
    const tabs: BrowserWindowDependencies['tabs'] = this.dependencies.tabs;
    const tabId: TabId | undefined = tabs.tabForContents(contentsId);
    if (tabId !== undefined) {
      return (
        tabs.isVisible &&
        tabId === tabs.state.activeTabId &&
        this.dependencies.dockedPages.shownIn(this.shellContentsId) === undefined
      );
    }
    return this.dependencies.dockedPages.shownIn(this.shellContentsId) !== undefined;
  }

  /**
   * Asks, over the page, whether a link may open in another app.
   * @param site The site asking.
   * @param appName The app the system would open it in.
   * @param url The link.
   * @returns Returns the answer, or `undefined` when the prompt was dismissed.
   */
  public async askAppLink(site: string, appName: string, url: string): Promise<AppLinkAnswer | undefined> {
    const result: DialogResult | undefined = await this.dependencies.popups.showDialog(
      this.pageTop(),
      PopupPlacement.BelowCenter,
      {
        title: `Open ${appName}?`,
        icon: 'external-link',
        message: `${site} wants to open this link in ${appName}:\n${url.length > appLinkShown ? `${url.slice(0, appLinkShown)}…` : url}`,
        fields: [
          {
            id: 'always',
            kind: DialogFieldKind.Checkbox,
            label: `Always open ${appName} links from ${site}`,
            value: 'false',
          },
        ],
        buttons: [
          { id: 'cancel', label: 'Cancel', role: DialogButtonRole.Cancel },
          { id: 'open', label: `Open ${appName}`, role: DialogButtonRole.Primary },
        ],
      },
    );
    if (result === undefined) {
      return undefined;
    }
    return {
      open: result.buttonId === 'open',
      always: result.buttonId === 'open' && result.values['always'] === 'true',
    };
  }

  /**
   * Asks, over the page, for a user name and password for HTTP sign-in.
   * @param site Who is asking, as Orbit knows it.
   * @param realm What the server says the sign-in is for (its words, made safe to show).
   * @param offerStop Whether to offer "Stop this page asking".
   * @returns Returns what the user typed, or no value when they cancelled.
   */
  public async askSignIn(site: string, realm: string, offerStop: boolean): Promise<PromptOutcome<SignInCredentials>> {
    const result: DialogResult | undefined = await this.dependencies.popups.showDialog(
      this.pageTop(),
      PopupPlacement.BelowCenter,
      {
        title: `Sign in to ${site}`,
        icon: 'lock',
        message:
          `${site} asks for a user name and password. Your connection to it is private only if its ` +
          `address starts with https.${realm === '' ? '' : `\nThe site says: “${realm}”`}`,
        fields: [
          { id: 'username', kind: DialogFieldKind.Text, label: 'User name', value: '' },
          { id: 'password', kind: DialogFieldKind.Password, label: 'Password', value: '' },
          ...stopField(offerStop),
        ],
        buttons: [
          { id: 'cancel', label: 'Cancel', role: DialogButtonRole.Cancel },
          { id: 'sign-in', label: 'Sign In', role: DialogButtonRole.Primary },
        ],
      },
    );
    const stop: boolean = result?.values['stop'] === 'true';
    if (result?.buttonId !== 'sign-in' || stop) {
      return { value: undefined, stop };
    }
    return {
      value: { username: result.values['username'] ?? '', password: result.values['password'] ?? '' },
      stop,
    };
  }

  /**
   * Asks, over the page, for the line of text a page's `prompt()` wants.
   * @param site Who is asking, as Orbit knows it.
   * @param message The page's question (its words, made safe to show).
   * @param value What the field starts with.
   * @param offerStop Whether to offer "Stop this page asking".
   * @returns Returns the text, or no value when the user cancelled.
   */
  public async askText(
    site: string,
    message: string,
    value: string,
    offerStop: boolean,
  ): Promise<PromptOutcome<string>> {
    const result: DialogResult | undefined = await this.dependencies.popups.showDialog(
      this.pageTop(),
      PopupPlacement.BelowCenter,
      {
        title: `${site} asks`,
        icon: 'chat-circle',
        message: message === '' ? undefined : `“${message}”`,
        fields: [{ id: 'answer', kind: DialogFieldKind.Text, label: 'Answer', value }, ...stopField(offerStop)],
        buttons: [
          { id: 'cancel', label: 'Cancel', role: DialogButtonRole.Cancel },
          { id: 'ok', label: 'OK', role: DialogButtonRole.Primary },
        ],
      },
    );
    const stop: boolean = result?.values['stop'] === 'true';
    return { value: result?.buttonId === 'ok' && !stop ? (result.values['answer'] ?? '') : undefined, stop };
  }

  /**
   * Asks, over the page, whether to leave a page that says it has changes not saved.
   * @param site The site.
   * @returns Returns `true` to leave.
   */
  public async askLeave(site: string): Promise<boolean> {
    const result: DialogResult | undefined = await this.dependencies.popups.showDialog(
      this.pageTop(),
      PopupPlacement.BelowCenter,
      {
        title: 'Leave this page?',
        icon: 'alert-triangle',
        message: `${site} says changes you made may not be saved.`,
        fields: [],
        buttons: [
          { id: 'stay', label: 'Stay', role: DialogButtonRole.Cancel },
          { id: 'leave', label: 'Leave', role: DialogButtonRole.Destructive },
        ],
      },
    );
    return result?.buttonId === 'leave';
  }

  /**
   * Asks, over the page, what to do about a page that has stopped responding.
   * @param site The site.
   * @returns Returns the choice, or `undefined` when the prompt was dismissed.
   */
  public async askUnresponsive(site: string): Promise<UnresponsiveChoice | undefined> {
    const result: DialogResult | undefined = await this.dependencies.popups.showDialog(
      this.pageTop(),
      PopupPlacement.BelowCenter,
      {
        title: 'This page isn’t responding',
        icon: 'hourglass',
        message: `${site} has stopped responding. You can wait for it, or stop it and reload it later.`,
        fields: [],
        buttons: [
          { id: UnresponsiveChoice.Stop, label: 'Stop Page', role: DialogButtonRole.Destructive },
          { id: UnresponsiveChoice.Wait, label: 'Wait', role: DialogButtonRole.Primary },
        ],
      },
    );
    return result?.buttonId === UnresponsiveChoice.Stop ? UnresponsiveChoice.Stop : UnresponsiveChoice.Wait;
  }

  /**
   * Tells the user something about the page, over it, for a few seconds.
   * @param title The heading.
   * @param icon Its icon.
   * @param message What to say.
   */
  public async showPageNotice(title: string, icon: string, message: string): Promise<void> {
    await this.dependencies.popups.showNotice(this.pageTop(), PopupPlacement.BelowCenter, {
      title,
      icon,
      message,
      buttons: [],
      durationMs: 8000,
    });
  }

  /**
   * Asks, over the page, which of the user's certificates to send a site that asks for one.
   * @returns Returns the index of the one chosen, or `undefined` for Don't Send.
   */
  public async askClientCertificate(host: string, labels: ReadonlyArray<string>): Promise<number | undefined> {
    const result: DialogResult | undefined = await this.dependencies.popups.showDialog(
      this.pageTop(),
      PopupPlacement.BelowCenter,
      {
        title: 'Send a certificate?',
        icon: 'certificate',
        message: `${host} asks for one of your certificates, which tells it who you are.`,
        fields: [
          {
            id: 'certificate',
            kind: DialogFieldKind.Select,
            label: 'Certificate',
            value: '0',
            options: labels.map((label: string, index: number): DialogOption => ({ value: String(index), label })),
          },
        ],
        buttons: [
          { id: 'none', label: 'Don’t Send', role: DialogButtonRole.Cancel },
          { id: 'send', label: 'Send', role: DialogButtonRole.Primary },
        ],
      },
    );
    const index: number = Number(result?.values['certificate']);
    return result?.buttonId === 'send' && Number.isInteger(index) && index >= 0 && index < labels.length
      ? index
      : undefined;
  }

  /**
   * Asks, over the page, whether to save (or update) the sign-in the user just sent.
   * @returns Returns the choice, or `undefined` for Not Now.
   */
  public async askSaveLogin(question: SaveLoginQuestion): Promise<SaveLoginChoice | undefined> {
    const site: string = hostOf(question.origin) ?? question.origin;
    const who: string = question.username === '' ? 'this site' : question.username;
    const result: DialogResult | undefined = await this.dependencies.popups.showDialog(
      this.pageTopRight(),
      PopupPlacement.BelowEnd,
      {
        title: question.isUpdate ? 'Update the saved password?' : 'Save password?',
        icon: 'key',
        message:
          `For ${who} on ${site}. Orbit keeps it on this computer, encrypted with the system keychain, and ` +
          'offers it on this site only.',
        fields: [],
        buttons: [
          { id: 'never', label: 'Never for This Site', role: DialogButtonRole.Secondary },
          { id: 'not-now', label: 'Not Now', role: DialogButtonRole.Cancel },
          { id: 'save', label: question.isUpdate ? 'Update' : 'Save', role: DialogButtonRole.Primary },
        ],
      },
    );
    switch (result?.buttonId) {
      case 'save':
        return SaveLoginChoice.Save;
      case 'never':
        return SaveLoginChoice.Never;
      default:
        return undefined;
    }
  }

  /**
   * Shows the site's saved sign-ins under the field the user moved into, in this window's tab.
   * @param box Where the field sits in the page.
   * @returns Returns the id of the sign-in chosen.
   */
  public async chooseLogin(box: SignInFieldBox, logins: ReadonlyArray<SavedLogin>): Promise<string | undefined> {
    if (!this.pageBounds.isVisible) {
      return undefined;
    }
    const entries: MenuEntries = new MenuEntries().heading('Saved sign-ins');
    for (const login of logins.slice(0, 20)) {
      entries.item(login.id, login.username === '' ? '(no username)' : login.username, { icon: 'key' });
    }
    const anchor: PopupAnchor = {
      x: this.pageBounds.x + Math.max(0, box.x),
      y: this.pageBounds.y + Math.max(0, box.y),
      width: box.width,
      height: box.height,
    };
    const choice: string | undefined = await this.dependencies.popups.showMenu(
      anchor,
      PopupPlacement.BelowStart,
      'Saved sign-ins',
      entries.build(),
    );
    return logins.some((login: SavedLogin): boolean => login.id === choice) ? choice : undefined;
  }

  /**
   * Shows one of the window's tabs and brings the window to the front on the browser, as tab search
   * does from any window.
   * @param tabId The tab.
   */
  public showTab(tabId: TabId): void {
    if (this.dependencies.tabs.tab(tabId) === undefined) {
      return;
    }
    this.dependencies.tabs.activate(tabId);
    this.dependencies.events.showBrowser();
    this.dependencies.shell.bringToFront();
  }

  /**
   * Asks, over this window's page, whether to go to a tab that already shows a page the user opened
   * again (from a docked app), or to open it in another tab.
   * @param tab The tab already showing it.
   * @returns Returns "switch" or "new", or `undefined` when the question was dismissed.
   */
  public async askToReopen(tab: TabState): Promise<'switch' | 'new' | undefined> {
    const address: string = tab.url.length > appLinkShown ? `${tab.url.slice(0, appLinkShown)}…` : tab.url;
    const result: DialogResult | undefined = await this.dependencies.popups.showDialog(
      this.pageTop(),
      PopupPlacement.BelowCenter,
      {
        title: 'This page is already open',
        icon: 'world',
        message: tab.title.trim() === '' || tab.title === tab.url ? address : `${tab.title}\n${address}`,
        fields: [],
        buttons: [
          { id: 'new', label: 'Open in a New Tab', role: DialogButtonRole.Secondary },
          { id: 'switch', label: 'Switch to the Tab', role: DialogButtonRole.Primary },
        ],
      },
    );
    switch (result?.buttonId) {
      case 'switch':
        return 'switch';
      case 'new':
        return 'new';
      default:
        return undefined;
    }
  }

  /**
   * Opens a link another app handed Orbit as a new tab here, and brings the window to the front on
   * the browser.
   * @param url The link, already checked.
   */
  public openIncomingLink(url: string): void {
    this.dependencies.tabs.openWhenReady(url);
    this.dependencies.events.showBrowser();
    this.dependencies.shell.bringToFront();
  }

  /** Says why a file dropped on the tab strip didn't open. */
  public async sayFileNotOpened(): Promise<void> {
    await this.dependencies.popups.showNotice(this.pageTop(), PopupPlacement.BelowCenter, {
      title: 'Not opened',
      icon: 'alert-triangle',
      message: 'A tab can open web page files only (.html or .htm).',
      buttons: [],
      durationMs: keptNoticeMs,
    });
  }

  /**
   * Takes the window to a new message in Orbit's mail, filled from a `mailto:` link in a page.
   * @param mailto The link.
   */
  public composeMail(mailto: string): void {
    this.dependencies.events.composeMail(mailto);
  }

  /**
   * Tells, over the page, that it tried to open a pop-up without a click.
   * @param site The site.
   * @returns Returns `true` when the user chose to always allow the site's pop-ups.
   */
  public async explainBlockedPopup(site: string): Promise<boolean> {
    const choice: string | undefined = await this.dependencies.popups.showNotice(
      this.pageTopRight(),
      PopupPlacement.BelowEnd,
      {
        title: 'Pop-up blocked',
        icon: 'app-window',
        message: `${site} tried to open a window without a click.`,
        buttons: [{ id: 'allow', label: `Always Allow on ${site}`, role: DialogButtonRole.Secondary }],
        durationMs: blockedPopupNoticeMs,
      },
    );
    return choice === 'allow';
  }

  /** Says, over the page gone full screen, how to come back. */
  public async explainFullScreen(): Promise<void> {
    // Once the window has grown to the screen: a pop-up shown while it moves is put away.
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, fullScreenSettleMs);
    });
    await this.dependencies.popups.showNotice(this.pageTop(), PopupPlacement.BelowCenter, {
      message: 'Press Esc to leave full screen',
      icon: 'arrows-maximize',
      buttons: [],
      durationMs: fullScreenNoticeMs,
    });
  }

  /** Explains, over the page, why a passkey request was declined. */
  public async explainPasskey(site: string): Promise<void> {
    await this.dependencies.popups.showNotice(this.pageTop(), PopupPlacement.BelowCenter, {
      title: 'Orbit can’t use passkeys yet',
      icon: 'key',
      message:
        `${site} asked for a passkey or security key. Orbit can’t use them yet, so it declined. ` +
        'Choose another way to sign in on the page, such as your password, a code or an authenticator app.',
      buttons: [],
      durationMs: passkeyNoticeMs,
    });
  }

  // Asks, then clears a site's cookies (its subdomains' too) and what its page stored, and reloads it.
  private async clearSiteData(tab: TabState, site: string): Promise<void> {
    const result: DialogResult | undefined = await this.dependencies.popups.showDialog(
      this.pageTop(),
      PopupPlacement.BelowCenter,
      {
        title: `Clear data for ${site}?`,
        icon: 'trash',
        message: 'Its cookies and what its pages stored on this computer are removed. This signs you out of it.',
        fields: [],
        buttons: [
          { id: 'cancel', label: 'Cancel', role: DialogButtonRole.Cancel },
          { id: 'clear', label: 'Clear', role: DialogButtonRole.Destructive },
        ],
      },
    );
    if (result?.buttonId !== 'clear') {
      return;
    }
    const origin: string = new URL(tab.url).origin;
    await this.dependencies.site.clearSite(site, [origin]);
    this.dependencies.tabs.run(tab.id, TabCommand.Reload);
  }

  public async clearBrowsingData(): Promise<void> {
    if (this.dependencies.isPrivate) {
      return;
    }
    const result: DialogResult | undefined = await this.dependencies.popups.showDialog(
      this.pageTop(),
      PopupPlacement.BelowCenter,
      {
        title: 'Clear browsing data',
        icon: 'trash',
        message:
          `${this.clearedWhere()} Bookmarks and passwords saved by sites are kept. Only history ` +
          'can be cleared by time; the rest is cleared in full.',
        fields: [
          {
            id: 'range',
            kind: DialogFieldKind.Select,
            label: 'History from',
            value: 'all',
            options: clearRanges.map((range: ClearRange): DialogOption => ({ value: range.id, label: range.label })),
          },
          { id: 'history', kind: DialogFieldKind.Checkbox, label: 'Browsing history', value: 'true' },
          {
            id: 'siteData',
            kind: DialogFieldKind.Checkbox,
            label: 'Cookies and site data (signs you out)',
            value: 'true',
          },
          { id: 'cache', kind: DialogFieldKind.Checkbox, label: 'Cached images and files', value: 'true' },
          { id: 'permissions', kind: DialogFieldKind.Checkbox, label: 'Site permissions', value: 'false' },
          { id: 'zoom', kind: DialogFieldKind.Checkbox, label: 'Zoom levels', value: 'false' },
        ],
        buttons: [
          { id: 'cancel', label: 'Cancel', role: DialogButtonRole.Cancel },
          { id: 'clear', label: 'Clear', role: DialogButtonRole.Destructive },
        ],
      },
    );
    if (result?.buttonId !== 'clear') {
      return;
    }
    const isChosen: (id: string) => boolean = (id: string): boolean => result.values[id] === 'true';
    const range: ClearRange | undefined = clearRanges.find(
      (each: ClearRange): boolean => each.id === result.values['range'],
    );
    await this.dependencies.commands.clearBrowsingData(
      {
        historySince: range?.ms === undefined ? undefined : Date.now() - range.ms,
        history: isChosen('history'),
        siteData: isChosen('siteData'),
        cache: isChosen('cache'),
        permissions: isChosen('permissions'),
        zoom: isChosen('zoom'),
      },
      this.dependencies.profileId,
    );
  }

  /**
   * Carries out an application menu command in this window.
   * @param command The command.
   * @param position The tab, for `ShowTab`.
   */
  public async runAppCommand(command: AppCommand, position: number): Promise<void> {
    const tabs: BrowserWindowDependencies['tabs'] = this.dependencies.tabs;
    const active: TabId | undefined = tabs.state.activeTabId;
    switch (command) {
      case AppCommand.NewTab:
        tabs.newTab(undefined);
        this.dependencies.events.command(ShellCommand.FocusAddress);
        return;
      case AppCommand.NewWindow:
      case AppCommand.NewPrivateWindow:
        this.dependencies.commands.openWindow(command === AppCommand.NewPrivateWindow, this.dependencies.profileId);
        return;
      case AppCommand.CloseTab:
        // Without the browser showing, there is no tab to close: close the window, as on macOS.
        if (!tabs.isVisible || active === undefined) {
          this.dependencies.shell.close();
        } else if (!this.lock.lockTabs) {
          tabs.close(active);
        }
        return;
      case AppCommand.CloseWindow:
        this.dependencies.shell.close();
        return;
      case AppCommand.ReopenClosedTab:
        tabs.reopenClosed();
        return;
      case AppCommand.FocusAddress:
        this.dependencies.events.command(ShellCommand.FocusAddress);
        return;
      case AppCommand.Find:
        this.dependencies.events.command(ShellCommand.Find);
        return;
      case AppCommand.FindNext:
        this.dependencies.events.command(ShellCommand.FindNext);
        return;
      case AppCommand.FindPrevious:
        this.dependencies.events.command(ShellCommand.FindPrevious);
        return;
      case AppCommand.SavePage: {
        // Only while the browser shows, and for a web page.
        const view: PageView | undefined = active === undefined ? undefined : tabs.view(active);
        const tab: TabState | undefined = active === undefined ? undefined : tabs.tab(active);
        if (tabs.isVisible && view !== undefined && tab?.internalPage === undefined && tab?.error === undefined) {
          void this.savePage(view, tab?.title ?? 'Page', false);
        }
        return;
      }
      case AppCommand.ToggleSidePanel:
        this.dependencies.events.command(ShellCommand.ToggleSidePanel);
        return;
      case AppCommand.SearchTabs:
        this.dependencies.events.command(ShellCommand.SearchTabs);
        return;
      case AppCommand.ShowHistory:
        tabs.showInternal(InternalPage.History);
        return;
      case AppCommand.ShowBookmarks:
        tabs.showInternal(InternalPage.Bookmarks);
        return;
      case AppCommand.NextTab:
        tabs.activateNeighbour(1);
        return;
      case AppCommand.PreviousTab:
        tabs.activateNeighbour(-1);
        return;
      case AppCommand.ShowTab:
        tabs.activateAt(position);
        return;
      case AppCommand.ViewSource:
        if (active !== undefined && tabs.tab(active)?.internalPage === undefined) {
          this.viewSource(tabs.tab(active)?.url ?? '');
        }
        return;
      case AppCommand.BookmarkPage:
        if (active !== undefined) {
          await this.editBookmark(active, this.pageTopRight());
        }
        return;
      case AppCommand.Print:
      case AppCommand.Reload:
      case AppCommand.ReloadIgnoringCache:
      case AppCommand.Back:
      case AppCommand.Forward:
      case AppCommand.ZoomIn:
      case AppCommand.ZoomOut:
      case AppCommand.ZoomReset:
      case AppCommand.InspectPage:
        if (await this.runOnDockedApp(tabCommandFor(command))) {
          return;
        }
        if (active !== undefined) {
          await this.runTabCommand(active, tabCommandFor(command));
        }
        return;
    }
  }

  /**
   * Runs a tab command, telling the user the new zoom when it changes.
   * @param tabId The tab.
   * @param command The command.
   * @returns Returns the window's tabs.
   */
  public async runTabCommand(tabId: TabId, command: TabCommand): Promise<BrowserState> {
    if (command === TabCommand.Inspect && this.dependencies.isPackaged) {
      return this.state;
    }
    const state: BrowserState = this.dependencies.tabs.run(tabId, command);
    if (isZoomCommand(command)) {
      await this.showZoom(tabId);
    }
    return state;
  }

  private async showZoom(tabId: TabId): Promise<void> {
    const factor: number = this.dependencies.tabs.tab(tabId)?.zoomFactor ?? 1;
    if ((await this.askZoom(factor, this.pageTopRight())) === 'reset') {
      this.dependencies.tabs.run(tabId, TabCommand.ZoomReset);
    }
  }

  /**
   * Runs a page command from the menus or a shortcut on the docked app the window shows, whose page
   * is the one in front while the tabs are hidden.
   * @param command The command.
   * @returns Returns `false` when the window shows no app, so the command is the active tab's.
   */
  private async runOnDockedApp(command: TabCommand): Promise<boolean> {
    const zoom: number | undefined = this.dependencies.dockedPages.run(this.shellContentsId, command);
    if (zoom === undefined) {
      return false;
    }
    if (isZoomCommand(command)) {
      await this.showAppZoom(zoom);
    }
    return true;
  }

  private async showAppZoom(factor: number): Promise<void> {
    const bounds: PageBounds | undefined = this.dependencies.dockedPages.shownIn(this.shellContentsId);
    const anchor: PopupAnchor =
      bounds === undefined ? this.pageTopRight() : { x: bounds.x + bounds.width - 8, y: bounds.y, width: 0, height: 0 };
    if ((await this.askZoom(factor, anchor)) === 'reset') {
      this.dependencies.dockedPages.run(this.shellContentsId, TabCommand.ZoomReset);
    }
  }

  private async askZoom(factor: number, anchor: PopupAnchor): Promise<string | undefined> {
    const zoom: number = Math.round(factor * 100);
    return this.dependencies.popups.showNotice(anchor, PopupPlacement.BelowEnd, {
      message: `Zoom ${String(zoom)}%`,
      icon: 'zoom-in',
      buttons: zoom === 100 ? [] : [{ id: 'reset', label: 'Reset', role: DialogButtonRole.Secondary }],
      durationMs: zoomNoticeMs,
    });
  }

  private async runTabMenu(tabId: TabId, choice: string | undefined): Promise<void> {
    const tabs: BrowserWindowDependencies['tabs'] = this.dependencies.tabs;
    switch (choice) {
      case TabMenuCommand.Reload:
        tabs.run(tabId, TabCommand.Reload);
        return;
      case TabMenuCommand.Duplicate:
        tabs.duplicate(tabId);
        return;
      case TabMenuCommand.Pin:
      case TabMenuCommand.Unpin:
        tabs.setPinned(tabId, choice === TabMenuCommand.Pin);
        return;
      case TabMenuCommand.Dock:
        this.dependencies.events.command(ShellCommand.DockTab, tabId);
        return;
      case TabMenuCommand.Mute:
      case TabMenuCommand.Unmute:
        tabs.setMuted(tabId, choice === TabMenuCommand.Mute);
        return;
      case TabMenuCommand.Bookmark:
        await this.editBookmark(tabId, this.pageTopRight());
        return;
      case TabMenuCommand.Close:
        tabs.close(tabId);
        return;
      case TabMenuCommand.CloseOthers:
        tabs.closeOthers(tabId);
        return;
      case TabMenuCommand.CloseToRight:
        tabs.closeToRight(tabId);
        return;
      case TabMenuCommand.MoveToNewWindow:
        this.moveToNewWindow(tabId);
        return;
      case TabMenuCommand.ReopenClosed:
        tabs.reopenClosed();
        return;
      default:
        return;
    }
  }

  /**
   * Moves a tab into a new window, its page still running: what it held (a form half filled, a video
   * playing) goes with it. A private window's tab is reopened at its address in a new private window
   * instead, as each private window keeps its pages in a session of its own.
   * @param tabId The tab.
   * @param at Where on the screen it was dropped, when dragged out of the strip.
   */
  public moveToNewWindow(tabId: TabId, at?: { readonly x: number; readonly y: number }): void {
    const tabs: BrowserWindowDependencies['tabs'] = this.dependencies.tabs;
    if (this.lock.lockTabs || tabs.state.tabs.length < 2 || tabs.tab(tabId) === undefined) {
      return;
    }
    if (!this.dependencies.isPrivate) {
      this.dependencies.commands.moveTabToNewWindow(this, tabId, at);
      return;
    }
    const url: string | undefined = tabs.reopenableUrl(tabId);
    if (url !== undefined) {
      this.dependencies.commands.openUrlInNewWindow(url, true, this.dependencies.profileId);
      tabs.close(tabId);
    }
  }

  /** Goes back or forward in the tab showing, as the mouse's buttons and a swipe do. */
  public goInHistory(isBack: boolean): void {
    const active: TabId | undefined = this.dependencies.tabs.state.activeTabId;
    if (active !== undefined && this.dependencies.tabs.isVisible) {
      this.dependencies.tabs.run(active, isBack ? TabCommand.Back : TabCommand.Forward);
    }
  }

  /**
   * Takes in a tab dragged onto this window's strip from another window.
   * @param tabId The tab.
   * @param index Where in the strip.
   */
  public takeTab(tabId: TabId, index: number): void {
    if (!this.lock.lockTabs) {
      this.dependencies.commands.moveTabToWindow(tabId, this, index);
    }
  }

  private otherProfiles(): ReadonlyArray<BrowserProfile> {
    return this.dependencies.commands
      .listProfiles()
      .filter((profile: BrowserProfile): boolean => profile.id !== this.dependencies.profileId);
  }

  // What clearing reaches: said by name once there is another profile it leaves alone.
  private clearedWhere(): string {
    const profiles: ReadonlyArray<BrowserProfile> = this.dependencies.commands.listProfiles();
    const own: BrowserProfile | undefined = profiles.find(
      (profile: BrowserProfile): boolean => profile.id === this.dependencies.profileId,
    );
    return profiles.length > 1 && own !== undefined
      ? `This clears it from the “${own.name}” profile; other profiles keep theirs.`
      : 'This clears it from every window.';
  }

  private async runBrowserMenu(choice: string | undefined): Promise<void> {
    const tabs: BrowserWindowDependencies['tabs'] = this.dependencies.tabs;
    const active: TabId | undefined = tabs.state.activeTabId;
    const profileId: string | undefined = profileOfMenuItem(choice);
    if (profileId !== undefined) {
      this.dependencies.commands.openWindow(false, profileId);
      return;
    }
    switch (choice) {
      case BrowserMenuCommand.NewTab:
        await this.runAppCommand(AppCommand.NewTab, 0);
        return;
      case BrowserMenuCommand.NewWindow:
      case BrowserMenuCommand.NewPrivateWindow:
        this.dependencies.commands.openWindow(
          choice === BrowserMenuCommand.NewPrivateWindow,
          this.dependencies.profileId,
        );
        return;
      case BrowserMenuCommand.History:
        tabs.showInternal(InternalPage.History);
        return;
      case BrowserMenuCommand.Bookmarks:
        tabs.showInternal(InternalPage.Bookmarks);
        return;
      case BrowserMenuCommand.SitePermissions:
        tabs.showInternal(InternalPage.Permissions);
        return;
      case BrowserMenuCommand.ImportBookmarks:
        await this.dependencies.commands.importBookmarks(this.dependencies.profileId);
        return;
      case BrowserMenuCommand.ExportBookmarks:
        await this.dependencies.commands.exportBookmarks(this.dependencies.profileId);
        return;
      case BrowserMenuCommand.ZoomIn:
      case BrowserMenuCommand.ZoomOut:
      case BrowserMenuCommand.ZoomReset:
        if (active !== undefined) {
          await this.runTabCommand(active, zoomCommandFor(choice));
        }
        return;
      case BrowserMenuCommand.Find:
        this.dependencies.events.command(ShellCommand.Find);
        return;
      case BrowserMenuCommand.Print:
        if (active !== undefined) {
          tabs.run(active, TabCommand.Print);
        }
        return;
      case BrowserMenuCommand.TranslatePage:
        // The window's page hands the page to the assistant, as only it knows which view is open.
        this.dependencies.events.command(ShellCommand.TranslatePage);
        return;
      case BrowserMenuCommand.SavePageToNotes:
      case BrowserMenuCommand.SaveLinkToNotes:
      case BrowserMenuCommand.AddPageAsTodo:
        if (active !== undefined) {
          await this.keepPage(active, choice);
        }
        return;
      case BrowserMenuCommand.ClearBrowsingData:
        await this.clearBrowsingData();
        return;
      case BrowserMenuCommand.KeepOnTop:
        this.setLock({ ...this.lock, keepOnTop: !this.lock.keepOnTop });
        return;
      case BrowserMenuCommand.PinInPlace:
        this.setLock({ ...this.lock, pinInPlace: !this.lock.pinInPlace });
        return;
      case BrowserMenuCommand.LockTabs:
        this.setLock({ ...this.lock, lockTabs: !this.lock.lockTabs });
        return;
      case BrowserMenuCommand.LockLayout:
        this.setLock({ ...this.lock, lockLayout: !this.lock.lockLayout });
        return;
      default:
        return;
    }
  }

  // The user chose this in the menu, which is their approval; the notes and to-dos parts are
  // reached only through their actions, by the browser as a whole.
  private async keepPage(
    tabId: TabId,
    choice: BrowserMenuCommand.SavePageToNotes | BrowserMenuCommand.SaveLinkToNotes | BrowserMenuCommand.AddPageAsTodo,
  ): Promise<void> {
    const tab: TabState | undefined = this.dependencies.tabs.state.tabs.find(
      (candidate: TabState): boolean => candidate.id === tabId,
    );
    if (tab === undefined) {
      return;
    }
    const commands: BrowserWindowDependencies['commands'] = this.dependencies.commands;
    const toNotes: boolean = choice !== BrowserMenuCommand.AddPageAsTodo;
    let title: string;
    let message: string;
    try {
      if (choice === BrowserMenuCommand.SavePageToNotes) {
        const saved: SavedPage = await commands.savePageToNotes({
          title: tab.title,
          url: tab.url,
          contentsId: this.dependencies.tabs.view(tabId)?.contentsId,
        });
        message = saved.hasArticle ? saved.title : `${saved.title}. Orbit found no article here, so kept the link.`;
      } else {
        message =
          choice === BrowserMenuCommand.SaveLinkToNotes
            ? await commands.saveLinkToNotes(tab.title, tab.url)
            : await commands.addPageAsTodo(tab.title, tab.url);
      }
      title = toNotes ? 'Saved to notes' : 'Added as a to-do';
    } catch {
      title = toNotes ? 'Not saved to notes' : 'Not added as a to-do';
      message = 'Orbit could not keep this page. Try again in a moment.';
    }
    await this.showKept(title, toNotes, message);
  }

  // The page menu's Save Selection to Notes: the text selected, as a quote, with where it came from.
  private async keepSelection(tabId: TabId, request: PageContextMenuRequest): Promise<void> {
    const tab: TabState | undefined = this.dependencies.tabs.state.tabs.find(
      (candidate: TabState): boolean => candidate.id === tabId,
    );
    let title: string = 'Saved to notes';
    let message: string;
    try {
      message = await this.dependencies.commands.saveSelectionToNotes(
        tab?.title ?? '',
        request.pageUrl,
        request.selectionText,
      );
    } catch {
      title = 'Not saved to notes';
      message = 'Orbit could not keep the selection. Try again in a moment.';
    }
    await this.showKept(title, true, message);
  }

  private async showKept(title: string, toNotes: boolean, message: string): Promise<void> {
    await this.dependencies.popups.showNotice(this.pageTop(), PopupPlacement.BelowCenter, {
      title,
      icon: toNotes ? 'notes' : 'list-check',
      message,
      buttons: [],
      durationMs: keptNoticeMs,
    });
  }

  private runPageMenu(tabId: TabId, request: PageContextMenuRequest, choice: string | undefined): void {
    if (choice === undefined) {
      return;
    }
    const view: PageView | undefined = this.dependencies.tabs.view(tabId);
    const suggestion: number | undefined = spellingSuggestionIndex(choice);
    if (suggestion !== undefined) {
      const word: string | undefined = request.dictionarySuggestions[suggestion];
      if (word !== undefined) {
        view?.replaceMisspelling(word);
      }
      return;
    }
    const action: MediaAction | undefined = mediaActionFor(choice, request.media);
    if (action !== undefined) {
      view?.runMediaAction(action);
      return;
    }
    if (!this.runLinkOrImageCommand(request, choice, view)) {
      this.runEditOrPageCommand(tabId, request, choice, view);
    }
  }

  // What the page menu does with the link or image under the pointer; answers whether it was one.
  private runLinkOrImageCommand(
    request: PageContextMenuRequest,
    choice: string | undefined,
    view: PageView | undefined,
  ): boolean {
    const tabs: BrowserWindowDependencies['tabs'] = this.dependencies.tabs;
    switch (choice) {
      case PageMenuCommand.OpenLinkInNewTab:
        tabs.openUrl(request.linkUrl, true);
        return true;
      case PageMenuCommand.OpenLinkInNewWindow:
        this.dependencies.commands.openUrlInNewWindow(
          request.linkUrl,
          this.dependencies.isPrivate,
          this.dependencies.profileId,
        );
        return true;
      case PageMenuCommand.OpenLinkInPrivateWindow:
        this.dependencies.commands.openUrlInNewWindow(request.linkUrl, true, this.dependencies.profileId);
        return true;
      case PageMenuCommand.SaveLink:
        // Through the page's own session, so a link behind a sign-in saves too.
        view?.download(request.linkUrl);
        return true;
      case PageMenuCommand.CopyLink:
        this.dependencies.clipboard.writeText(request.linkUrl);
        return true;
      case PageMenuCommand.OpenImageInNewTab:
        tabs.openUrl(request.imageUrl, true);
        return true;
      case PageMenuCommand.SaveImage:
        view?.download(request.imageUrl);
        return true;
      case PageMenuCommand.CopyImage:
        view?.copyImageAt(request.x, request.y);
        return true;
      case PageMenuCommand.CopyImageAddress:
        this.dependencies.clipboard.writeText(request.imageUrl);
        return true;
      case PageMenuCommand.OpenMediaInNewTab:
        tabs.openUrl(request.mediaUrl ?? '', true);
        return true;
      case PageMenuCommand.SaveMedia:
        view?.download(request.mediaUrl ?? '');
        return true;
      case PageMenuCommand.CopyMediaAddress:
        this.dependencies.clipboard.writeText(request.mediaUrl ?? '');
        return true;
      default:
        return false;
    }
  }

  private runEditOrPageCommand(
    tabId: TabId,
    request: PageContextMenuRequest,
    choice: string | undefined,
    view: PageView | undefined,
  ): void {
    const tabs: BrowserWindowDependencies['tabs'] = this.dependencies.tabs;
    switch (choice) {
      case PageMenuCommand.AddToDictionary:
        if (request.misspelledWord !== '') {
          view?.addToDictionary(request.misspelledWord);
        }
        return;
      case PageMenuCommand.Undo:
        view?.undo();
        return;
      case PageMenuCommand.Redo:
        view?.redo();
        return;
      case PageMenuCommand.Cut:
        view?.cut();
        return;
      case PageMenuCommand.Copy:
        view?.copy();
        return;
      case PageMenuCommand.Paste:
        view?.paste();
        return;
      case PageMenuCommand.PasteAndMatchStyle:
        view?.pasteAndMatchStyle();
        return;
      case PageMenuCommand.SelectAll:
        view?.selectAll();
        return;
      case PageMenuCommand.SaveSelectionToNotes:
        void this.keepSelection(tabId, request);
        return;
      case PageMenuCommand.TranslatePage:
        this.dependencies.events.command(ShellCommand.TranslatePage);
        return;
      case PageMenuCommand.SearchSelection:
        tabs.openUrl(
          this.dependencies.searchUrl().replace('%s', encodeURIComponent(request.selectionText.trim())),
          false,
        );
        return;
      case PageMenuCommand.Back:
        tabs.run(tabId, TabCommand.Back);
        return;
      case PageMenuCommand.Forward:
        tabs.run(tabId, TabCommand.Forward);
        return;
      case PageMenuCommand.Reload:
        tabs.run(tabId, TabCommand.Reload);
        return;
      case PageMenuCommand.ViewSource:
        this.viewSource(request.pageUrl);
        return;
      case PageMenuCommand.ViewFrameSource:
        this.viewSource(request.frameUrl ?? '');
        return;
      case PageMenuCommand.Inspect:
        if (!this.dependencies.isPackaged || this.dependencies.developerTools?.() === true) {
          tabs.run(tabId, TabCommand.Inspect);
        }
        return;
      case PageMenuCommand.LookUp:
        view?.lookUpSelection();
        return;
      case PageMenuCommand.ReloadFrame:
        view?.reloadMenuFrame();
        return;
      case PageMenuCommand.Print:
        view?.print();
        return;
      case PageMenuCommand.SavePage:
      case PageMenuCommand.SavePdf:
        if (view !== undefined) {
          void this.savePage(view, tabs.tab(tabId)?.title ?? 'Page', choice === PageMenuCommand.SavePdf);
        }
        return;
      default:
        return;
    }
  }

  // Save Page As and Save as PDF: asks where, then writes the page there; a notice says if it failed.
  private async savePage(view: PageView, title: string, isPdf: boolean): Promise<void> {
    try {
      await this.dependencies.commands.savePage(view, title, isPdf);
    } catch {
      await this.dependencies.popups.showNotice(this.pageTop(), PopupPlacement.BelowCenter, {
        title: 'Not saved',
        icon: 'alert-triangle',
        message: 'Orbit could not save this page. Try again, or choose another folder.',
        buttons: [],
        durationMs: keptNoticeMs,
      });
    }
  }

  // What was copied, cut to an address's length, goes where the address bar would take it.
  private pasteAndGo(text: string): void {
    const input: string = text.trim().replace(/\s+/g, ' ').slice(0, pastedLength);
    const tabs: BrowserWindowDependencies['tabs'] = this.dependencies.tabs;
    const active: TabId | undefined = tabs.state.activeTabId;
    if (input === '') {
      return;
    }
    if (active === undefined) {
      tabs.newTab(input);
    } else {
      tabs.navigate(active, input);
    }
  }

  // The source opens in a tab of its own, beside the page, as in other browsers.
  private viewSource(pageUrl: string): void {
    if (isWebUrl(pageUrl)) {
      this.dependencies.tabs.openUrl(`view-source:${pageUrl}`, false);
    }
  }

  private parentOf(id: string): string | undefined {
    const store: BrowserWindowDependencies['bookmarks'] = this.dependencies.bookmarks;
    for (const folder of flattenBookmarkFolders(store.bookmarks)) {
      if (store.node(folder.id)?.children.some((child: BookmarkNode): boolean => child.id === id) === true) {
        return folder.id;
      }
    }
    return undefined;
  }

  // Prompts about the page open from the top of the page, centred.
  private pageTop(): PopupAnchor {
    return { x: this.pageBounds.x, y: this.pageBounds.y, width: this.pageBounds.width, height: 0 };
  }

  private pageTopRight(): PopupAnchor {
    return { x: this.pageBounds.x + this.pageBounds.width - 8, y: this.pageBounds.y, width: 0, height: 0 };
  }
}

// A tab menu's "Move Tab to …" choice names the window it moves to.
function moveTargetOf(choice: string | undefined): number | undefined {
  const match: RegExpExecArray | null = /^move-to-window:(\d+)$/.exec(choice ?? '');
  return match?.[1] === undefined ? undefined : Number(match[1]);
}

/** How far back Clear Browsing Data clears history. */
interface ClearRange {
  readonly id: string;
  readonly label: string;
  /** How far back, or `undefined` for all of it. */
  readonly ms: number | undefined;
}

const hourMs: number = 60 * 60 * 1000;
const clearRanges: ReadonlyArray<ClearRange> = [
  { id: 'hour', label: 'The last hour', ms: hourMs },
  { id: 'day', label: 'The last 24 hours', ms: 24 * hourMs },
  { id: 'week', label: 'The last 7 days', ms: 7 * 24 * hourMs },
  { id: 'month', label: 'The last 4 weeks', ms: 28 * 24 * hourMs },
  { id: 'all', label: 'All time', ms: undefined },
];

function describeBlocked(count: number): string {
  if (count === 0) {
    return 'Nothing blocked on this page';
  }
  return count === 1
    ? '1 ad or tracker blocked on this page'
    : `${String(count)} ads and trackers blocked on this page`;
}

// From a page's third prompt on, the user may stop it asking (see `PagePromptGuard`).
function stopField(offerStop: boolean): ReadonlyArray<DialogField> {
  return offerStop
    ? [{ id: 'stop', kind: DialogFieldKind.Checkbox, label: 'Stop this page asking', value: 'false' }]
    : [];
}

function tabCommandFor(command: AppCommand): TabCommand {
  switch (command) {
    case AppCommand.Print:
      return TabCommand.Print;
    case AppCommand.ReloadIgnoringCache:
      return TabCommand.ReloadIgnoringCache;
    case AppCommand.Back:
      return TabCommand.Back;
    case AppCommand.Forward:
      return TabCommand.Forward;
    case AppCommand.ZoomIn:
      return TabCommand.ZoomIn;
    case AppCommand.ZoomOut:
      return TabCommand.ZoomOut;
    case AppCommand.ZoomReset:
      return TabCommand.ZoomReset;
    case AppCommand.InspectPage:
      return TabCommand.Inspect;
    default:
      return TabCommand.Reload;
  }
}

function zoomCommandFor(choice: BrowserMenuCommand): TabCommand {
  switch (choice) {
    case BrowserMenuCommand.ZoomIn:
      return TabCommand.ZoomIn;
    case BrowserMenuCommand.ZoomOut:
      return TabCommand.ZoomOut;
    default:
      return TabCommand.ZoomReset;
  }
}

function isZoomCommand(command: TabCommand): boolean {
  return command === TabCommand.ZoomIn || command === TabCommand.ZoomOut || command === TabCommand.ZoomReset;
}
