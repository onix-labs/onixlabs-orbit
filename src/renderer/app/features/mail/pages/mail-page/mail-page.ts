import type { MailCategory } from '@shared/mail/mail-category';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { WhenDialog } from '../../components/when-dialog/when-dialog';
import type { WhenDialogData } from '../../components/when-dialog/when-dialog-data';
import { LaterListDialog } from '../../components/later-list-dialog/later-list-dialog';
import type { LaterLine } from '../../components/later-list-dialog/later-list-dialog-data';
import type { LaterListDialogData } from '../../components/later-list-dialog/later-list-dialog-options';
import type { LaterListChoice } from '../../components/later-list-dialog/later-list-choice';
import { laterChoices } from '../../services/later-choices';
import { formatWhen } from '../../services/format-when';
import type { ScheduledMail } from '@shared/mail/scheduled-mail';
import type { SnoozedMail } from '@shared/mail/snoozed-mail';
import type { AttachmentPreview } from '@shared/mail/attachment-preview';
import { AttachmentPreviewKind } from '@shared/mail/attachment-preview-kind';
import { AttachmentPreviewDialog } from '../../components/attachment-preview-dialog/attachment-preview-dialog';
import type { OpenAttachmentResult } from '@shared/mail/open-attachment-result';
import { AttachmentOpenRisk } from '@shared/mail/attachment-open-risk';
import { Dialog, DialogConfig, type DialogRef } from '@angular/cdk/dialog';
import { Overlay } from '@angular/cdk/overlay';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  afterRenderEffect,
  ElementRef,
  type OnInit,
  type Signal,
  signal,
  viewChild,
  type WritableSignal,
} from '@angular/core';
import { FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, type ParamMap, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { EmptyState } from '@pebble/components/empty-state/empty-state';
import { Icon } from '@pebble/components/icon/icon';
import { Notice } from '@pebble/components/notice/notice';
import { ScrollArea } from '@pebble/components/scroll-area/scroll-area';
import { Spinner } from '@pebble/components/spinner/spinner';
import { SplitPane } from '@pebble/components/split-pane/split-pane';
import { Switch } from '@pebble/components/switch/switch';
import { Chip } from '@pebble/components/chip/chip';
import { Select } from '@pebble/components/select/select';
import type { SelectOption } from '@pebble/components/select/select-option';
import { TextField } from '@pebble/components/text-field/text-field';
import { Intent } from '@pebble/core/intent';
import { PebbleConfirm } from '@pebble/services/pebble-confirm';
import { PebbleDialog } from '@pebble/services/pebble-dialog';
import { PebbleToasts } from '@pebble/services/pebble-toasts';
import { BulkAction } from '@shared/mail/bulk-action';
import { FolderAction } from '@shared/mail/folder-action';
import type { AccountId } from '@shared/accounts/account-id';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { Account } from '@shared/accounts/account';
import type { ConnectedAccount } from '@shared/accounts/connected-account';
import { AccountProvider } from '@shared/accounts/account-provider';
import { MailboxSettingsOutcome } from '@shared/mail/mailbox-settings/mailbox-settings-outcome';
import type { MailboxSettingsResult } from '@shared/mail/mailbox-settings/mailbox-settings-result';
import { ComposeMode } from '@shared/mail/compose-mode';
import type { ComposeSettings } from '@shared/mail/compose-settings';
import type { MailAttachment } from '@shared/mail/mail-attachment';
import type { MailConversation } from '@shared/mail/mail-conversation';
import type { MailFolder } from '@shared/mail/mail-folder';
import type { MailSearchFilters } from '@shared/mail/mail-search-filters';
import { MailFolderRole } from '@shared/mail/mail-folder-role';
import { MailLinkKind } from '@shared/mail/mail-link-kind';
import type { MailMessage } from '@shared/mail/mail-message';
import type { AttachedItem } from '@shared/ai/attached-item';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import type { MailSignature } from '@shared/mail/mail-signature';
import type { MailtoDraft } from '@shared/mail/mailto-draft';
import type { UnsentDraft } from '@shared/mail/unsent-draft';
import { parseMailtoUrl } from '@shared/mail/parse-mailto-url';
import { safeMailtoUrl } from '@shared/web/safe-mailto-url';
import { firstValueFrom } from 'rxjs';

import { AssistantLauncher } from '../../../../shared/ui/assistant-launcher/assistant-launcher';
import { AppPath } from '../../../../app-path';
import { AutoReplyBanner } from '../../components/auto-reply-banner/auto-reply-banner';
import { ComposeDialog } from '../../components/compose-dialog/compose-dialog';
import { MailSidebar } from '../../components/mail-sidebar/mail-sidebar';
import type { ListViewport } from '../../components/message-list/list-viewport';
import { messageRowHeight } from '../../components/message-list/message-row-height';
import { MessageList } from '../../components/message-list/message-list';
import { ReadingPane } from '../../components/reading-pane/reading-pane';
import { MovePicker } from '../../components/move-picker/move-picker';
import type { MovePickerData } from '../../components/move-picker/move-picker-data';
import type { FolderChoice } from '../../components/move-picker/folder-choice';
import { FolderNameDialog } from '../../components/folder-name-dialog/folder-name-dialog';
import type { FolderNameDialogData } from '../../components/folder-name-dialog/folder-name-dialog-data';
import type { FolderNode } from '../../services/folder-node';
import { folderTree } from '../../services/folder-tree';
import { ShortcutHelp } from '../../components/shortcut-help/shortcut-help';
import { SourceDialog } from '../../components/source-dialog/source-dialog';
import type { SourceDialogData } from '../../components/source-dialog/source-dialog-data';
import type { MailUnsubscribe } from '@shared/mail/mail-unsubscribe';
import type { ListView } from '../../services/list-view';
import { rowKey } from '../../services/row-key';
import type { ComposeDialogData } from '../../services/compose-dialog-data';
import type { ComposeDraft } from '../../services/compose-draft';
import type { ComposeAction } from '../../services/compose-action';
import { createComposeDraft } from '../../services/create-compose-draft';
import { draftFromMessage } from '../../services/draft-from-message';
import { draftFromUnsent } from '../../services/draft-from-unsent';
import { MailLinkOpener } from '../../services/mail-link-opener';
import { MailShortcut } from '../../services/mail-shortcut';
import { mailShortcutForKey } from '../../services/mail-shortcut-for-key';
import { mailCategoryNames } from '../../services/mail-category-names';
import { MailStore } from '../../services/mail-store';
import { attachedEmail } from '../../services/attached-email';
import { hasFilters } from '../../services/has-filters';
import { periodStart } from '../../services/period-start';
import { RecentSearches } from '../../services/recent-searches';
import { SearchPeriod } from '../../services/search-period';
import { SearchScope } from '../../services/search-scope';
import { newEventQueryOf } from './new-event-query-of';
import type { SearchFormControls } from './search-form-controls';

/**
 * Mail: accounts and folders, the message list and the reading pane, side by side. Keyboard: J and
 * K move through the list, R, A and F reply, reply to all and forward, E archives, # deletes and C
 * writes a new message.
 */
/** Scrolling this close to the end lists more. */
const nearEndPixels: number = 1200;

@Component({
  selector: 'app-mail-page',
  imports: [
    AssistantLauncher,
    AutoReplyBanner,
    ReactiveFormsModule,
    RouterLink,
    Button,
    Chip,
    EmptyState,
    Icon,
    MailSidebar,
    MessageList,
    Notice,
    ReadingPane,
    ScrollArea,
    Select,
    Spinner,
    SplitPane,
    Switch,
    TextField,
  ],
  templateUrl: './mail-page.html',
  styleUrl: './mail-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown)': 'onKeydown($event)',
  },
})
export class MailPage implements OnInit {
  protected readonly assistantPart: OrbitPartName = OrbitPartName.Mail;
  /** The open email, which the Ask button attaches to the question. */
  protected readonly openEmail: Signal<AttachedItem | undefined>;
  protected readonly sizes: WritableSignal<ReadonlyArray<number>> = signal<ReadonlyArray<number>>([232, 380]);
  protected readonly settingsPath: AppPath = AppPath.Settings;
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly warning: Intent = Intent.Warning;
  protected readonly info: Intent = Intent.Info;
  protected readonly danger: Intent = Intent.Danger;
  /** The time "Today" and "Yesterday" count from, moved on every minute so they stay true past midnight. */
  protected readonly now: WritableSignal<Date> = signal<Date>(new Date());
  protected readonly searchForm: FormGroup<SearchFormControls>;
  protected readonly unreadOnly: WritableSignal<boolean> = signal<boolean>(false);
  protected readonly flaggedOnly: WritableSignal<boolean> = signal<boolean>(false);
  protected readonly withAttachments: WritableSignal<boolean> = signal<boolean>(false);
  protected readonly showFilters: WritableSignal<boolean> = signal<boolean>(false);
  protected readonly isSearchFocused: WritableSignal<boolean> = signal<boolean>(false);
  protected readonly scopeOptions: ReadonlyArray<SelectOption> = [
    { value: SearchScope.Folder, label: 'This folder' },
    { value: SearchScope.Account, label: 'This account' },
    { value: SearchScope.Everywhere, label: 'Everywhere' },
  ];
  protected readonly periodOptions: ReadonlyArray<SelectOption> = [
    { value: SearchPeriod.Any, label: 'Any time' },
    { value: SearchPeriod.Week, label: 'Past week' },
    { value: SearchPeriod.Month, label: 'Past month' },
    { value: SearchPeriod.Year, label: 'Past year' },
  ];
  protected readonly isSearching: Signal<boolean>;
  protected readonly emptyHeading: Signal<string>;
  protected readonly modes: typeof ComposeMode = ComposeMode;
  /** Messages being written when Orbit last closed, offered to carry on with. */
  protected readonly unsent: WritableSignal<ReadonlyArray<UnsentDraft>> = signal<ReadonlyArray<UnsentDraft>>([]);
  /** The part of the message list on screen. */
  protected readonly viewport: WritableSignal<ListViewport | undefined> = signal<ListViewport | undefined>(undefined);
  protected readonly listFooter: Signal<string | undefined>;
  protected readonly bulk: typeof BulkAction = BulkAction;
  protected readonly showOptions: ReadonlyArray<SelectOption> = [
    { value: 'all', label: 'All messages' },
    { value: 'unread', label: 'Unread' },
    { value: 'flagged', label: 'Flagged' },
    { value: 'attachments', label: 'With attachments' },
  ];
  protected readonly sortOptions: ReadonlyArray<SelectOption> = [
    { value: 'newest', label: 'Newest first' },
    { value: 'oldest', label: 'Oldest first' },
  ];
  /** Which messages the list shows, as the Show control names it. */
  protected readonly shown: Signal<string>;
  protected readonly sortOrder: Signal<string>;
  /** In Junk, "Not junk" takes the place of "Junk". */
  protected readonly isInJunk: Signal<boolean>;
  /** Deleted Items and Junk can be emptied. */
  protected readonly canEmpty: Signal<boolean>;
  /** The open folder is one of the user's own, so it can be renamed, moved or deleted. */
  protected readonly isOwnFolder: Signal<boolean>;
  /** The messages a dragged row carries. */
  private dragged: ReadonlyArray<MailMessageSummary> = [];
  private composeRef: DialogRef<ComposeAction, ComposeDialog> | undefined = undefined;
  private readonly rowsArea: Signal<ElementRef<HTMLElement> | undefined> = viewChild('rowsArea', {
    read: ElementRef<HTMLElement>,
  });
  /** The row at the top of the screen, so new mail arriving above it doesn't move the list. */
  private anchor: string | undefined = undefined;

  public constructor(
    protected readonly store: MailStore,
    private readonly dialog: Dialog,
    private readonly overlay: Overlay,
    private readonly links: MailLinkOpener,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly destroyRef: DestroyRef,
    protected readonly recentSearches: RecentSearches,
    private readonly dialogs: PebbleDialog,
    private readonly confirm: PebbleConfirm,
    private readonly toasts: PebbleToasts,
    private readonly bridge: OrbitBridge,
    formBuilder: NonNullableFormBuilder,
  ) {
    this.openEmail = computed<AttachedItem | undefined>((): AttachedItem | undefined =>
      attachedEmail(store.shownMessage()),
    );
    this.shown = computed<string>((): string => {
      const view: ListView = store.view();
      if (view.isUnreadOnly) {
        return 'unread';
      }
      if (view.isFlaggedOnly) {
        return 'flagged';
      }
      return view.isWithAttachmentsOnly ? 'attachments' : 'all';
    });
    this.sortOrder = computed<string>((): string => (store.view().isOldestFirst ? 'oldest' : 'newest'));
    this.isInJunk = computed<boolean>((): boolean => store.selectedFolder()?.role === MailFolderRole.Junk);
    this.isOwnFolder = computed<boolean>(
      (): boolean => !store.isSearchActive() && store.selectedFolder()?.role === MailFolderRole.Other,
    );
    this.canEmpty = computed<boolean>((): boolean => {
      const role: MailFolderRole | undefined = store.selectedFolder()?.role;
      return !store.isSearchActive() && (role === MailFolderRole.Trash || role === MailFolderRole.Junk);
    });
    this.searchForm = formBuilder.group<SearchFormControls>({
      query: formBuilder.control<string>(''),
      scope: formBuilder.control<string>(SearchScope.Everywhere),
      from: formBuilder.control<string>(''),
      to: formBuilder.control<string>(''),
      period: formBuilder.control<string>(SearchPeriod.Any),
    });
    this.isSearching = computed<boolean>((): boolean => store.isSearchActive());
    this.emptyHeading = computed<string>((): string => (this.isSearching() ? 'No messages found' : 'Nothing here'));
    this.listFooter = computed<string | undefined>((): string | undefined => {
      if (store.isLoadingOlder()) {
        return 'Loading older mail…';
      }
      return store.isAtEnd() && !this.isSearching() ? 'That’s all the mail here.' : undefined;
    });
    // After the rows are drawn, so the list is already as tall as its new rows.
    afterRenderEffect((): void => {
      this.keepPlace(store.rows());
    });
    const clock: ReturnType<typeof setInterval> = setInterval((): void => {
      this.now.set(new Date());
    }, 60_000);
    destroyRef.onDestroy((): void => {
      clearInterval(clock);
    });
  }

  public ngOnInit(): void {
    void this.startAndListen();
  }

  // File › New Message (and anything else) brings the user here with `compose=new` (and a link in a
  // web page with `mailto=` as well), and a clicked new-mail notification with `openAccount` and
  // `openMessage`; the query is cleared at once so the same request works again.
  private async startAndListen(): Promise<void> {
    await this.store.start();
    this.unsent.set(await this.store.loadUnsent());
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params: ParamMap): void => {
      if (params.get('compose') === 'new') {
        const mailto: string | null = params.get('mailto');
        void this.router.navigate([], {
          queryParams: { compose: null, mailto: null },
          queryParamsHandling: 'merge',
          replaceUrl: true,
        });
        void this.compose(ComposeMode.New, mailto === null ? undefined : parseMailtoUrl(mailto));
      }
      const accountId: string | null = params.get('openAccount');
      const messageId: string | null = params.get('openMessage');
      if (accountId !== null && messageId !== null) {
        void this.router.navigate([], {
          queryParams: { openAccount: null, openMessage: null },
          queryParamsHandling: 'merge',
          replaceUrl: true,
        });
        void this.store.openById(accountId, messageId);
      }
    });
  }

  protected async search(): Promise<void> {
    const controls: SearchFormControls = this.searchForm.controls;
    const after: string | undefined = periodStart(this.periodOf(controls.period.value), new Date());
    const filters: MailSearchFilters = {
      ...(controls.from.value.trim() === '' ? {} : { from: controls.from.value.trim() }),
      ...(controls.to.value.trim() === '' ? {} : { to: controls.to.value.trim() }),
      ...(this.unreadOnly() ? { isUnread: true } : {}),
      ...(this.flaggedOnly() ? { isFlagged: true } : {}),
      ...(this.withAttachments() ? { hasAttachment: true } : {}),
      ...(after === undefined ? {} : { after }),
    };
    const query: string = controls.query.value;
    if (query.trim() === '' && !hasFilters(filters)) {
      return;
    }
    this.recentSearches.remember(query);
    await this.store.search(query, { scope: this.scopeOf(controls.scope.value), filters });
  }

  protected async searchAgain(query: string): Promise<void> {
    this.searchForm.controls.query.setValue(query);
    await this.search();
  }

  protected async toggleFilter(filter: WritableSignal<boolean>): Promise<void> {
    filter.set(!filter());
    if (this.isSearching() || this.searchForm.controls.query.value.trim() !== '') {
      await this.search();
    }
  }

  protected onSearchFocus(isFocused: boolean): void {
    this.isSearchFocused.set(isFocused);
  }

  protected async clearSearch(): Promise<void> {
    this.resetFilters();
    this.searchForm.controls.query.setValue('');
    await this.store.selectUnified();
  }

  protected async selectUnified(): Promise<void> {
    this.resetFilters();
    this.searchForm.controls.query.setValue('');
    await this.store.selectUnified();
  }

  protected async selectFolder(folder: MailFolder): Promise<void> {
    this.resetFilters();
    this.searchForm.controls.query.setValue('');
    await this.store.selectFolder(folder);
  }

  /** Opens the calendar's event window for a new event made from the open message. */
  protected async newEventFromMessage(): Promise<void> {
    const message: MailMessage | undefined = this.store.message();
    if (message !== undefined) {
      await this.router.navigate(['/', AppPath.Calendar], { queryParams: newEventQueryOf(message) });
    }
  }

  protected async open(message: MailMessageSummary): Promise<void> {
    await this.store.open(message);
  }

  protected async compose(mode: ComposeMode, link?: MailtoDraft): Promise<void> {
    const message: MailMessage | undefined = mode === ComposeMode.New ? undefined : this.store.message();
    // One message at a time: a second would hide behind the first.
    if ((mode !== ComposeMode.New && message === undefined) || this.composeRef !== undefined) {
      return;
    }
    const writable: ReadonlyArray<ConnectedAccount> = this.store
      .mailAccounts()
      .filter((account: ConnectedAccount): boolean => !account.needsSignIn);
    if (writable.length === 0) {
      this.toasts.show('Add a mail account to write messages from Orbit.', Intent.Neutral, {
        label: 'Add an account',
        run: (): void => {
          void this.router.navigate(['/', this.settingsPath], { queryParams: { section: 'accounts' } });
        },
      });
      return;
    }
    const account: Account | undefined =
      this.store.accountOf(message) ??
      writable.find(
        (candidate: ConnectedAccount): boolean => candidate.id === this.store.selection().folder?.accountId,
      );
    const [signatures, settings]: [ReadonlyArray<MailSignature>, ComposeSettings] = await Promise.all([
      this.store.loadSignatures(),
      this.store.loadComposeSettings(),
    ]);
    const draft: ComposeDraft = createComposeDraft(
      mode,
      message,
      account,
      writable[0]?.id,
      signatures,
      settings.isReplyBelowQuote,
    );
    await this.openCompose(
      link === undefined ? draft : { ...draft, ...link, body: `${link.body}${draft.body}` },
      writable,
      signatures,
    );
  }

  /** Opens a draft from Drafts to carry on with; sending it deletes the draft. */
  protected async editDraft(message: MailMessage): Promise<void> {
    if (this.composeRef === undefined) {
      await this.openCompose(draftFromMessage(message), this.writableAccounts(), await this.store.loadSignatures());
    }
  }

  /** Carries on with a message the user was writing when Orbit last closed. */
  protected async carryOn(unsent: UnsentDraft): Promise<void> {
    if (this.composeRef !== undefined) {
      return;
    }
    this.unsent.set(this.unsent().filter((other: UnsentDraft): boolean => other.localId !== unsent.localId));
    await this.openCompose(draftFromUnsent(unsent), this.writableAccounts(), await this.store.loadSignatures());
  }

  protected async discardUnsent(unsent: UnsentDraft): Promise<void> {
    this.unsent.set(this.unsent().filter((other: UnsentDraft): boolean => other.localId !== unsent.localId));
    await this.store.discardDraft({
      accountId: unsent.mail.accountId,
      localId: unsent.localId,
      ...(unsent.remoteId === undefined ? {} : { remoteId: unsent.remoteId }),
    });
  }

  protected isDraft(message: MailMessage): boolean {
    return this.store
      .folders()
      .some(
        (folder: MailFolder): boolean =>
          folder.accountId === message.accountId &&
          folder.id === message.folderId &&
          folder.role === MailFolderRole.Drafts,
      );
  }

  private resetFilters(): void {
    this.unreadOnly.set(false);
    this.flaggedOnly.set(false);
    this.withAttachments.set(false);
    this.searchForm.patchValue({ from: '', to: '', period: SearchPeriod.Any }, { emitEvent: false });
  }

  private scopeOf(value: string): SearchScope {
    switch (value) {
      case 'folder':
        return SearchScope.Folder;
      case 'account':
        return SearchScope.Account;
      default:
        return SearchScope.Everywhere;
    }
  }

  private periodOf(value: string): SearchPeriod {
    switch (value) {
      case 'week':
        return SearchPeriod.Week;
      case 'month':
        return SearchPeriod.Month;
      case 'year':
        return SearchPeriod.Year;
      default:
        return SearchPeriod.Any;
    }
  }

  private writableAccounts(): ReadonlyArray<ConnectedAccount> {
    return this.store.mailAccounts().filter((account: ConnectedAccount): boolean => !account.needsSignIn);
  }

  private async openCompose(
    draft: ComposeDraft,
    accounts: ReadonlyArray<ConnectedAccount>,
    signatures: ReadonlyArray<MailSignature>,
  ): Promise<void> {
    const data: ComposeDialogData = { draft, accounts, outbox: this.store, signatures };
    this.composeRef = this.dialog.open<ComposeAction, ComposeDialogData, ComposeDialog>(
      ComposeDialog,
      this.composeConfig(data),
    );
    // The window sends or saves before it closes, so nothing is left to do with what it closes with.
    await firstValueFrom(this.composeRef.closed);
    this.composeRef = undefined;
  }

  // The compose window sits at the bottom right without a backdrop, so the mail behind it can be
  // read (and J and K still move through it) while a message is written.
  private composeConfig(
    data: ComposeDialogData,
  ): DialogConfig<ComposeDialogData, DialogRef<ComposeAction, ComposeDialog>> {
    const config: DialogConfig<ComposeDialogData, DialogRef<ComposeAction, ComposeDialog>> = new DialogConfig<
      ComposeDialogData,
      DialogRef<ComposeAction, ComposeDialog>
    >();
    config.data = data;
    config.ariaLabel = 'Write a message';
    config.ariaModal = false;
    config.hasBackdrop = false;
    config.disableClose = true;
    config.panelClass = ['pebble-dialog-pane', 'mail-compose-pane'];
    config.positionStrategy = this.overlay.position().global().bottom('1rem').right('1rem');
    config.autoFocus = 'first-tabbable';
    config.restoreFocus = true;
    return config;
  }

  protected categoryName(category: MailCategory): string {
    return mailCategoryNames.get(category) ?? category;
  }

  protected setShown(value: string): void {
    this.store.setView({
      ...this.store.view(),
      isUnreadOnly: value === 'unread',
      isFlaggedOnly: value === 'flagged',
      isWithAttachmentsOnly: value === 'attachments',
    });
  }

  protected setSortOrder(value: string): void {
    this.store.setView({ ...this.store.view(), isOldestFirst: value === 'oldest' });
  }

  protected async markAllRead(): Promise<void> {
    await this.store.applyToFolder(FolderAction.MarkAllRead);
  }

  protected async empty(): Promise<void> {
    const name: string = this.store.selectedFolder()?.name ?? 'this folder';
    const isSure: boolean = await this.confirm.ask({
      heading: `Empty ${name}?`,
      message: `Everything in ${name} will be deleted for good. This can’t be undone.`,
      confirmLabel: 'Empty',
      destructive: true,
    });
    if (isSure) {
      await this.store.applyToFolder(FolderAction.Empty);
    }
  }

  // A dragged row carries the selection when it is part of it, or else just itself.
  protected onRowDrag(row: MailConversation): void {
    this.dragged = this.store.selectedRows().has(rowKey(row)) ? this.store.selectedMessages() : row.messages;
  }

  protected async dropOnFolder(folder: MailFolder): Promise<void> {
    const mine: ReadonlyArray<MailMessageSummary> = this.dragged.filter(
      (message: MailMessageSummary): boolean => message.accountId === folder.accountId,
    );
    this.dragged = [];
    await this.store.applyTo(BulkAction.Move, mine, folder.id);
  }

  /** Asks which folder the selection (or the open message) goes to, then moves it there. */
  protected async chooseFolder(): Promise<void> {
    const accountId: AccountId | undefined = this.movingAccount();
    if (accountId === undefined) {
      if (this.store.selectionCount() > 0) {
        this.toasts.show('Choose messages from one account to move them together.', Intent.Neutral);
      }
      return;
    }
    const current: MailFolder | undefined = this.store.selectedFolder();
    const choices: ReadonlyArray<FolderChoice> = folderTree(this.store.foldersOf(accountId))
      .filter(
        (node: FolderNode): boolean =>
          node.folder.role !== MailFolderRole.Drafts &&
          node.folder.role !== MailFolderRole.All &&
          !(node.folder.id === current?.id && node.folder.accountId === current.accountId),
      )
      .map((node: FolderNode): FolderChoice => ({ folder: node.folder, path: node.path }));
    const chosen: FolderChoice | undefined = await this.pick('Move to', choices);
    if (chosen?.folder !== undefined) {
      await this.store.moveTo(chosen.folder);
    }
  }

  /** Makes a folder inside the open one when it is the user's own, or else at the top of its account. */
  protected async newFolder(): Promise<void> {
    const open: MailFolder | undefined = this.store.selectedFolder();
    const accountId: AccountId | undefined = open?.accountId ?? this.writableAccounts()[0]?.id;
    if (accountId === undefined) {
      return;
    }
    const parent: MailFolder | undefined = this.isOwnFolder() ? open : undefined;
    const name: string | undefined = await this.askName(
      parent === undefined ? 'New folder' : `New folder in ${parent.name}`,
      '',
      'Make',
    );
    if (name !== undefined) {
      await this.store.createFolder(accountId, name, parent?.id);
    }
  }

  protected async renameFolder(): Promise<void> {
    const folder: MailFolder | undefined = this.store.selectedFolder();
    if (folder === undefined || !this.isOwnFolder()) {
      return;
    }
    const name: string | undefined = await this.askName(`Rename ${folder.name}`, folder.name, 'Rename');
    if (name !== undefined && name !== folder.name) {
      await this.store.renameFolder(folder, name);
    }
  }

  /** Moves the open folder inside another of the user's own, or to the top; never inside itself. */
  protected async moveFolder(): Promise<void> {
    const folder: MailFolder | undefined = this.store.selectedFolder();
    if (folder === undefined || !this.isOwnFolder()) {
      return;
    }
    const nodes: ReadonlyArray<FolderNode> = folderTree(this.store.foldersOf(folder.accountId));
    const own: FolderNode | undefined = nodes.find((node: FolderNode): boolean => node.folder.id === folder.id);
    const choices: ReadonlyArray<FolderChoice> = [
      { folder: undefined, path: 'Top level' },
      ...nodes
        .filter(
          (node: FolderNode): boolean =>
            node.folder.role === MailFolderRole.Other &&
            node.folder.id !== folder.parentId &&
            own !== undefined &&
            node.path !== own.path &&
            !node.path.startsWith(`${own.path} / `),
        )
        .map((node: FolderNode): FolderChoice => ({ folder: node.folder, path: node.path })),
    ];
    const chosen: FolderChoice | undefined = await this.pick(`Move ${folder.name} to`, choices);
    if (chosen !== undefined) {
      await this.store.moveFolder(folder, chosen.folder);
    }
  }

  protected async deleteFolder(): Promise<void> {
    const folder: MailFolder | undefined = this.store.selectedFolder();
    if (folder === undefined || !this.isOwnFolder()) {
      return;
    }
    const isSure: boolean = await this.confirm.ask({
      heading: `Delete ${folder.name}?`,
      message: 'The folders inside it are deleted too. Its mail goes to Deleted Items, or keeps its other labels.',
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (isSure) {
      await this.store.deleteFolder(folder);
    }
  }

  private async askName(heading: string, name: string, confirmLabel: string): Promise<string | undefined> {
    const ref: DialogRef<string | undefined, FolderNameDialog> = this.dialogs.open<
      string | undefined,
      FolderNameDialogData,
      FolderNameDialog
    >(FolderNameDialog, { data: { heading, name, confirmLabel }, label: heading, width: '24rem' });
    return firstValueFrom(ref.closed);
  }

  private async pick(heading: string, choices: ReadonlyArray<FolderChoice>): Promise<FolderChoice | undefined> {
    const ref: DialogRef<FolderChoice | undefined, MovePicker> = this.dialogs.open<
      FolderChoice | undefined,
      MovePickerData,
      MovePicker
    >(MovePicker, { data: { heading, choices }, label: heading, width: '26rem' });
    return firstValueFrom(ref.closed);
  }

  protected showShortcuts(): void {
    this.dialogs.open<undefined, undefined, ShortcutHelp>(ShortcutHelp, {
      label: 'Keyboard shortcuts',
      width: '40rem',
    });
  }

  // Messages move within one account, so a selection across two can't go to one folder.
  private movingAccount(): AccountId | undefined {
    const selected: ReadonlyArray<MailMessageSummary> = this.store.selectedMessages();
    if (selected.length === 0) {
      return this.store.message()?.accountId;
    }
    const accounts: ReadonlySet<AccountId> = new Set<AccountId>(
      selected.map((message: MailMessageSummary): AccountId => message.accountId),
    );
    return accounts.size === 1 ? selected[0]?.accountId : undefined;
  }

  private toggleOpenSelected(): void {
    const row: MailConversation | undefined = this.store.selectedConversation();
    if (row !== undefined) {
      this.store.toggleSelected(row);
    }
  }

  protected onRowsScroll(): void {
    const area: HTMLElement | undefined = this.rowsArea()?.nativeElement;
    if (area === undefined) {
      return;
    }
    this.viewport.set({ top: area.scrollTop, height: area.clientHeight });
    const first: MailConversation | undefined = this.store.rows()[Math.floor(area.scrollTop / messageRowHeight)];
    this.anchor = area.scrollTop > 0 && first !== undefined ? rowKey(first) : undefined;
    // Near the end, more of the mailbox is listed (and fetched, once what is kept runs out).
    if (area.scrollTop + area.clientHeight > area.scrollHeight - nearEndPixels) {
      void this.store.showMore();
    }
  }

  // When mail arrives above the row at the top of the screen, the list moves down with it.
  private keepPlace(rows: ReadonlyArray<MailConversation>): void {
    const area: HTMLElement | undefined = this.rowsArea()?.nativeElement;
    const anchor: string | undefined = this.anchor;
    if (area === undefined || anchor === undefined) {
      return;
    }
    const index: number = rows.findIndex((row: MailConversation): boolean => rowKey(row) === anchor);
    const shownAt: number = Math.floor(area.scrollTop / messageRowHeight);
    if (index > shownAt) {
      area.scrollTop += (index - shownAt) * messageRowHeight;
    }
  }

  protected async openLink(url: string): Promise<void> {
    if ((await this.links.open(url)) === MailLinkKind.Mail) {
      // A message's link, like a web page's, can't add a blind copy.
      await this.compose(ComposeMode.New, parseMailtoUrl(safeMailtoUrl(url) ?? ''));
    }
  }

  protected viewSource(message: MailMessage): void {
    this.dialogs.open<undefined, SourceDialogData, SourceDialog>(SourceDialog, {
      data: { ref: { accountId: message.accountId, messageId: message.id }, subject: message.subject },
      label: 'Message source',
      width: '48rem',
    });
  }

  /**
   * Leaves a newsletter's list, asking first and saying where the request goes: in one click where
   * the list allows, else by writing to its address or opening its page.
   */
  protected async unsubscribe(message: MailMessage): Promise<void> {
    const way: MailUnsubscribe | undefined = message.unsubscribe;
    if (way === undefined) {
      return;
    }
    const sender: string = message.from.address.split('@').at(-1)?.toLowerCase() ?? '';
    const name: string = message.from.name === '' ? message.from.address : message.from.name;
    if (way.isOneClick && way.web !== undefined) {
      const host: string = new URL(way.web).hostname;
      const isElsewhere: boolean =
        sender !== '' && host !== sender && !host.endsWith(`.${sender}`) && !sender.endsWith(`.${host}`);
      const isSure: boolean = await this.confirm.ask({
        heading: `Unsubscribe from ${name}?`,
        message:
          `Orbit will ask ${host} to stop sending you this mail.` +
          (isElsewhere ? ` That isn’t the sender’s own address (${sender}).` : ''),
        confirmLabel: 'Unsubscribe',
      });
      if (isSure) {
        await this.store.unsubscribeOneClick(message);
      }
      return;
    }
    if (way.mailto !== undefined) {
      await this.compose(ComposeMode.New, parseMailtoUrl(safeMailtoUrl(way.mailto) ?? ''));
      return;
    }
    if (way.web !== undefined) {
      const host: string = new URL(way.web).hostname;
      const isSure: boolean = await this.confirm.ask({
        heading: `Unsubscribe from ${name}?`,
        message: `Orbit will open ${host} in the browser, where you can finish unsubscribing.`,
        confirmLabel: 'Open the page',
      });
      if (isSure) {
        await this.links.open(way.web);
      }
    }
  }

  /** Outlook, Gmail and the pretend inbox can block a sender with a rule of their own. */
  protected canBlockSender(message: MailMessage): boolean {
    const provider: AccountProvider | undefined = this.store
      .accounts()
      .find((account: ConnectedAccount): boolean => account.id === message.accountId)?.provider;
    return (
      message.from.address !== '' &&
      (provider === AccountProvider.Microsoft ||
        provider === AccountProvider.Google ||
        provider === AccountProvider.Pretend)
    );
  }

  /**
   * Blocks the sender, after asking, with a rule kept by the account's service that bins their
   * mail as it arrives. It shows with the account's rules, where it can be removed.
   */
  protected async blockSender(message: MailMessage): Promise<void> {
    const address: string = message.from.address;
    const isSure: boolean = await this.confirm.ask({
      heading: `Block ${address}?`,
      message:
        'Orbit adds a rule to this account that deletes their mail as it arrives. You can remove it under Settings › Accounts › Rules.',
      confirmLabel: 'Block',
      destructive: true,
    });
    if (!isSure) {
      return;
    }
    try {
      const result: MailboxSettingsResult = await this.bridge.mail.mailboxSettings.blockSender({
        accountId: message.accountId,
        address,
      });
      switch (result.outcome) {
        case MailboxSettingsOutcome.Saved:
          this.toasts.show(`Blocked ${address}`, Intent.Success);
          return;
        case MailboxSettingsOutcome.NeedsPermission:
          this.toasts.show('Reconnect this account in Settings › Accounts to let Orbit add rules.', Intent.Warning);
          return;
        case MailboxSettingsOutcome.Refused:
        case MailboxSettingsOutcome.Failed:
          this.toasts.show(result.message ?? 'The sender wasn’t blocked. Try again in a moment.', Intent.Danger);
          return;
      }
    } catch {
      this.toasts.show('The sender wasn’t blocked. Try again in a moment.', Intent.Danger);
    }
  }

  /** Mail that came to the user, not what they wrote or already threw out. */
  protected canReportPhishing(): boolean {
    const role: MailFolderRole | undefined = this.store.selectedFolder()?.role;
    return (
      role !== MailFolderRole.Junk &&
      role !== MailFolderRole.Sent &&
      role !== MailFolderRole.Drafts &&
      role !== MailFolderRole.Trash
    );
  }

  /** Reports a message as phishing, after asking, since the service is sent the message. */
  protected async reportPhishing(message: MailMessage): Promise<void> {
    const provider: AccountProvider | undefined = this.store
      .accounts()
      .find((account: ConnectedAccount): boolean => account.id === message.accountId)?.provider;
    const isSure: boolean = await this.confirm.ask({
      heading: 'Report this message as phishing?',
      message: phishingNote(provider),
      confirmLabel: 'Report',
      destructive: true,
    });
    if (isSure) {
      await this.store.reportPhishing(message);
    }
  }

  /**
   * Opens an attachment in its default app; one that could run programs, or isn't what its name
   * says, only after asking.
   */
  protected async openAttachment(attachment: MailAttachment): Promise<void> {
    const first: OpenAttachmentResult | undefined = await this.store.openAttachment(attachment, false);
    if (first === undefined || first.isOpened) {
      return;
    }
    const isSure: boolean = await this.confirm.ask({
      heading: `Open “${first.fileName}”?`,
      message:
        first.risk === AttachmentOpenRisk.Mismatch
          ? 'This file isn’t the kind of file its name says. It was saved to Downloads; open it only if you trust the sender.'
          : 'This kind of file can run programs or install software on your Mac. It was saved to Downloads; open it only if you trust the sender.',
      confirmLabel: 'Open',
      destructive: true,
    });
    if (isSure) {
      await this.store.openAttachment(attachment, true);
    }
  }

  /** Previews an attachment: a picture or text in a dialog, a PDF in a window of its own. */
  protected async previewAttachment(attachment: MailAttachment): Promise<void> {
    const preview: AttachmentPreview | undefined = await this.store.previewAttachment(attachment);
    if (preview === undefined || preview.kind === AttachmentPreviewKind.Pdf) {
      return;
    }
    if (preview.kind === AttachmentPreviewKind.None) {
      this.toasts.show(`Orbit can’t preview ${attachment.name}. Open or save it instead.`, Intent.Neutral);
      return;
    }
    this.dialogs.open<undefined, AttachmentPreview, AttachmentPreviewDialog>(AttachmentPreviewDialog, {
      data: preview,
      label: preview.name,
      width: '48rem',
    });
  }

  /** Asks until when, then snoozes the open message. */
  protected async snooze(): Promise<void> {
    const ref: DialogRef<string | undefined, WhenDialog> = this.dialogs.open<
      string | undefined,
      WhenDialogData,
      WhenDialog
    >(WhenDialog, {
      data: { heading: 'Snooze until', confirmLabel: 'Snooze', choices: laterChoices(new Date()) },
      label: 'Snooze until',
      width: '24rem',
    });
    const until: string | undefined = await firstValueFrom(ref.closed);
    if (until !== undefined) {
      await this.store.snooze(until);
    }
  }

  /** Messages set to send later: each can be edited (taken back to compose) or cancelled. */
  protected async showScheduled(): Promise<void> {
    const scheduled: ReadonlyArray<ScheduledMail> = await this.bridge.mail.listScheduled();
    const chosen: LaterListChoice | undefined = await this.pickLater({
      heading: 'Scheduled',
      lines: scheduled.map((item: ScheduledMail): LaterLine => ({
        id: item.id,
        title: item.subject || '(no subject)',
        detail: `To ${item.to}${item.isHeldByOrbit ? ' · Orbit sends it, so leave it running' : ''}`,
        when: formatWhen(item.sendAt),
      })),
      actions: [
        { action: 'edit', label: 'Edit' },
        { action: 'cancel', label: 'Cancel' },
      ],
      empty: 'No messages are set to send later.',
    });
    if (chosen === undefined) {
      return;
    }
    try {
      const kept: UnsentDraft | null = await this.bridge.mail.cancelScheduled({
        id: chosen.id,
        keepAsDraft: chosen.action === 'edit',
      });
      if (kept !== null) {
        await this.carryOn(kept);
      } else {
        this.toasts.show('Cancelled. It won’t be sent.', Intent.Neutral);
      }
    } catch {
      this.toasts.show('That message already went.', Intent.Neutral);
    }
  }

  /** Messages snoozed: each can be brought back now. */
  protected async showSnoozed(): Promise<void> {
    const snoozed: ReadonlyArray<SnoozedMail> = await this.bridge.mail.listSnoozed();
    const chosen: LaterListChoice | undefined = await this.pickLater({
      heading: 'Snoozed',
      lines: snoozed.map((item: SnoozedMail): LaterLine => ({
        id: `${item.accountId} ${item.messageId}`,
        title: item.subject || '(no subject)',
        detail: item.from,
        when: formatWhen(item.until),
      })),
      actions: [{ action: 'unsnooze', label: 'Bring back now' }],
      empty: 'No messages are snoozed.',
    });
    const item: SnoozedMail | undefined = snoozed.find(
      (candidate: SnoozedMail): boolean => `${candidate.accountId} ${candidate.messageId}` === chosen?.id,
    );
    if (item !== undefined) {
      await this.bridge.mail.unsnooze({ accountId: item.accountId, messageId: item.messageId });
      await this.store.reload();
    }
  }

  private async pickLater(data: LaterListDialogData): Promise<LaterListChoice | undefined> {
    const ref: DialogRef<LaterListChoice | undefined, LaterListDialog> = this.dialogs.open<
      LaterListChoice | undefined,
      LaterListDialogData,
      LaterListDialog
    >(LaterListDialog, { data, label: data.heading, width: '36rem' });
    return firstValueFrom(ref.closed);
  }

  protected async saveAttachment(attachment: MailAttachment): Promise<void> {
    await this.store.saveAttachment(attachment);
  }

  protected async reconnect(account: ConnectedAccount): Promise<void> {
    await this.store.reconnect(account);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const target: EventTarget | null = event.target;
    const typing: boolean =
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      target instanceof HTMLSelectElement ||
      (target instanceof HTMLElement && target.isContentEditable);
    const isModalOpen: boolean = this.dialog.openDialogs.some(
      (ref: DialogRef): boolean => ref.config.ariaModal !== false,
    );
    if (typing || isModalOpen) {
      return;
    }
    const shortcut: MailShortcut | undefined = mailShortcutForKey(event);
    // Escape is only the selection's while there is one; otherwise it belongs to whatever else.
    if (shortcut === MailShortcut.ClearSelection && this.store.selectionCount() === 0) {
      return;
    }
    if (shortcut !== undefined) {
      event.preventDefault();
      void this.run(shortcut);
    }
  }

  private async run(shortcut: MailShortcut): Promise<void> {
    switch (shortcut) {
      case MailShortcut.Next:
        await this.store.openNext();
        return;
      case MailShortcut.Previous:
        await this.store.openPrevious();
        return;
      case MailShortcut.Reply:
        await this.compose(ComposeMode.Reply);
        return;
      case MailShortcut.ReplyAll:
        await this.compose(ComposeMode.ReplyAll);
        return;
      case MailShortcut.Forward:
        await this.compose(ComposeMode.Forward);
        return;
      case MailShortcut.NextUnread:
        await this.store.openNextUnread();
        return;
      case MailShortcut.Archive:
        await (this.store.selectionCount() > 0 ? this.store.applyTo(BulkAction.Archive) : this.store.archive());
        return;
      case MailShortcut.Delete:
        await (this.store.selectionCount() > 0 ? this.store.applyTo(BulkAction.Delete) : this.store.remove());
        return;
      case MailShortcut.Move:
        await this.chooseFolder();
        return;
      case MailShortcut.Junk:
        await (this.isInJunk() ? this.store.notJunk() : this.store.junk());
        return;
      case MailShortcut.ToggleSelected:
        this.toggleOpenSelected();
        return;
      case MailShortcut.SelectAll:
        this.store.selectAll();
        return;
      case MailShortcut.ClearSelection:
        this.store.clearSelection();
        return;
      case MailShortcut.Undo:
        await this.store.undoLast();
        return;
      case MailShortcut.Compose:
        await this.compose(ComposeMode.New);
        return;
      case MailShortcut.Help:
        this.showShortcuts();
        return;
    }
  }
}

// What reporting does at each service, so nobody thinks more was reported than was.
function phishingNote(provider: AccountProvider | undefined): string {
  switch (provider) {
    case AccountProvider.Microsoft:
      return 'Orbit moves it to Junk and reports it to Microsoft as phishing.';
    case AccountProvider.Google:
      return 'Orbit moves it to Spam, which Gmail learns from. Gmail takes phishing reports only on its own website.';
    default:
      return 'Orbit moves it to Junk and marks it as phishing for your mail server’s filter, where it has one.';
  }
}
