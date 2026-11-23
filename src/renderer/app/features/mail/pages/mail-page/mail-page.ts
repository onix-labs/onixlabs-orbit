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
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { Account } from '@shared/accounts/account';
import type { ConnectedAccount } from '@shared/accounts/connected-account';
import { ComposeMode } from '@shared/mail/compose-mode';
import type { ComposeSettings } from '@shared/mail/compose-settings';
import type { MailAttachment } from '@shared/mail/mail-attachment';
import type { MailConversation } from '@shared/mail/mail-conversation';
import type { MailFolder } from '@shared/mail/mail-folder';
import type { MailSearchFilters } from '@shared/mail/mail-search-filters';
import { MailFolderRole } from '@shared/mail/mail-folder-role';
import { MailLinkKind } from '@shared/mail/mail-link-kind';
import type { MailMessage } from '@shared/mail/mail-message';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import type { MailSignature } from '@shared/mail/mail-signature';
import type { MailtoDraft } from '@shared/mail/mailto-draft';
import type { UnsentDraft } from '@shared/mail/unsent-draft';
import { parseMailtoUrl } from '@shared/mail/parse-mailto-url';
import { firstValueFrom } from 'rxjs';

import { AssistantLauncher } from '../../../../shared/ui/assistant-launcher/assistant-launcher';
import { AppPath } from '../../../../app-path';
import { ComposeDialog } from '../../components/compose-dialog/compose-dialog';
import { MailSidebar } from '../../components/mail-sidebar/mail-sidebar';
import type { ListViewport } from '../../components/message-list/list-viewport';
import { messageRowHeight } from '../../components/message-list/message-row-height';
import { MessageList } from '../../components/message-list/message-list';
import { ReadingPane } from '../../components/reading-pane/reading-pane';
import type { ComposeDialogData } from '../../services/compose-dialog-data';
import type { ComposeDraft } from '../../services/compose-draft';
import type { ComposeAction } from '../../services/compose-action';
import { createComposeDraft } from '../../services/create-compose-draft';
import { draftFromMessage } from '../../services/draft-from-message';
import { draftFromUnsent } from '../../services/draft-from-unsent';
import { MailLinkOpener } from '../../services/mail-link-opener';
import { MailShortcut } from '../../services/mail-shortcut';
import { mailShortcutForKey } from '../../services/mail-shortcut-for-key';
import { MailStore } from '../../services/mail-store';
import { hasFilters } from '../../services/has-filters';
import { periodStart } from '../../services/period-start';
import { RecentSearches } from '../../services/recent-searches';
import { SearchPeriod } from '../../services/search-period';
import { SearchScope } from '../../services/search-scope';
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
    formBuilder: NonNullableFormBuilder,
  ) {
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

  // File › New Message (and anything else) brings the user here with `compose=new`; the query is
  // cleared at once so the same menu item works again.
  private async startAndListen(): Promise<void> {
    await this.store.start();
    this.unsent.set(await this.store.loadUnsent());
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params: ParamMap): void => {
      if (params.get('compose') === 'new') {
        void this.router.navigate([], {
          queryParams: { compose: null },
          queryParamsHandling: 'merge',
          replaceUrl: true,
        });
        void this.compose(ComposeMode.New);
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

  protected onRowsScroll(): void {
    const area: HTMLElement | undefined = this.rowsArea()?.nativeElement;
    if (area === undefined) {
      return;
    }
    this.viewport.set({ top: area.scrollTop, height: area.clientHeight });
    const first: MailConversation | undefined = this.store.rows()[Math.floor(area.scrollTop / messageRowHeight)];
    this.anchor = area.scrollTop > 0 && first !== undefined ? this.keyOf(first) : undefined;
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
    const index: number = rows.findIndex((row: MailConversation): boolean => this.keyOf(row) === anchor);
    const shownAt: number = Math.floor(area.scrollTop / messageRowHeight);
    if (index > shownAt) {
      area.scrollTop += (index - shownAt) * messageRowHeight;
    }
  }

  private keyOf(row: MailConversation): string {
    return `${row.latest.accountId}/${row.latest.id}`;
  }

  protected async openLink(url: string): Promise<void> {
    if ((await this.links.open(url)) === MailLinkKind.Mail) {
      await this.compose(ComposeMode.New, parseMailtoUrl(url));
    }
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
      case MailShortcut.Archive:
        await this.store.archive();
        return;
      case MailShortcut.Delete:
        await this.store.remove();
        return;
      case MailShortcut.Compose:
        await this.compose(ComposeMode.New);
        return;
    }
  }
}
