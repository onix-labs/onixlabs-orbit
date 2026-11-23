import { computed, Injectable, type OnDestroy, signal, type Signal, type WritableSignal } from '@angular/core';
import { Intent } from '@pebble/core/intent';
import { PebbleToasts } from '@pebble/services/pebble-toasts';
import type { Account } from '@shared/accounts/account';
import type { AccountId } from '@shared/accounts/account-id';
import { AccountCapability } from '@shared/accounts/account-capability';
import type { ConnectedAccount } from '@shared/accounts/connected-account';
import { SignInOutcome } from '@shared/accounts/sign-in-outcome';
import type { SignInResult } from '@shared/accounts/sign-in-result';
import { InvitationResponse } from '@shared/calendar/models/invitation-response';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';
import type { AddedInvitation } from '@shared/mail/added-invitation';
import type { ComposeSettings } from '@shared/mail/compose-settings';
import type { CopiedMessage } from '@shared/mail/copied-message';
import type { DraftRef } from '@shared/mail/draft-ref';
import type { DraftSaveRequest } from '@shared/mail/draft-save-request';
import type { DraftSaveResult } from '@shared/mail/draft-save-result';
import type { UnsentDraft } from '@shared/mail/unsent-draft';
import { groupConversations } from '@shared/mail/group-conversations';
import type { InvitationAnswer } from '@shared/mail/invitation-answer';
import type { MailAddress } from '@shared/mail/mail-address';
import type { MailAttachment } from '@shared/mail/mail-attachment';
import type { MailConversation } from '@shared/mail/mail-conversation';
import type { LoadOlderResult } from '@shared/mail/load-older-result';
import type { MailFolder } from '@shared/mail/mail-folder';
import type { MailSearchFilters } from '@shared/mail/mail-search-filters';
import type { SearchMailRequest } from '@shared/mail/search-mail-request';
import type { ServerSearchResult } from '@shared/mail/server-search-result';
import type { MailFolderRef } from '@shared/mail/mail-folder-ref';
import type { MailFolderId } from '@shared/mail/mail-folder-id';
import { MailFolderRole } from '@shared/mail/mail-folder-role';
import type { MailMessage } from '@shared/mail/mail-message';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import type { MailSendResult } from '@shared/mail/mail-send-result';
import type { MailSignature } from '@shared/mail/mail-signature';
import type { MessageRef } from '@shared/mail/message-ref';
import type { OutgoingMail } from '@shared/mail/outgoing-mail';
import type { StagedAttachment } from '@shared/mail/staged-attachment';
import type { StagedAttachmentId } from '@shared/mail/staged-attachment-id';
import type { SavedAttachment } from '@shared/mail/saved-attachment';

import { OrbitBridge } from '../../../core/platform/orbit-bridge';
import type { ComposeOutbox } from './compose-outbox';
import type { LabelChange } from './label-change';
import type { SearchOptions } from './search-options';
import { SearchScope } from './search-scope';
import { hasFilters } from './has-filters';
import { readFileBytes } from './read-file-bytes';
import { MailboxKind } from './mailbox-kind';
import type { MailboxSelection } from './mailbox-selection';
import { singleConversations } from './single-conversations';

/** Rows listed at first, and added each time the user scrolls to the end. */
const pageSize: number = 200;
/** Pages of older mail fetched each time the list reaches the end of what is kept. */
const pagesPerStretch: number = 4;
const unified: MailboxSelection = { kind: MailboxKind.Unified, folder: undefined };

/**
 * The mail screen's state: the accounts and their folders, the chosen mailbox or search, its
 * messages grouped into conversations, and the open message. Reloads whenever the main process
 * reports a change, and turns failures into a message the user can read.
 */
@Injectable()
export class MailStore implements OnDestroy, ComposeOutbox {
  public readonly accounts: Signal<ReadonlyArray<ConnectedAccount>>;
  public readonly folders: Signal<ReadonlyArray<MailFolder>>;
  public readonly selection: Signal<MailboxSelection>;
  public readonly query: Signal<string>;
  public readonly message: Signal<MailMessage | undefined>;
  public readonly isLoading: Signal<boolean>;
  public readonly isOpening: Signal<boolean>;
  public readonly error: Signal<string | undefined>;
  public readonly conversationView: Signal<boolean>;

  public readonly mailAccounts: Signal<ReadonlyArray<ConnectedAccount>> = computed<ReadonlyArray<ConnectedAccount>>(
    (): ReadonlyArray<ConnectedAccount> =>
      this.accountList().filter((account: ConnectedAccount): boolean =>
        account.capabilities.includes(AccountCapability.Mail),
      ),
  );
  public readonly lapsedAccounts: Signal<ReadonlyArray<ConnectedAccount>> = computed<ReadonlyArray<ConnectedAccount>>(
    (): ReadonlyArray<ConnectedAccount> =>
      this.mailAccounts().filter((account: ConnectedAccount): boolean => account.needsSignIn),
  );
  public readonly rows: Signal<ReadonlyArray<MailConversation>> = computed<ReadonlyArray<MailConversation>>(
    (): ReadonlyArray<MailConversation> =>
      this.isConversationView() ? groupConversations(this.listed()) : singleConversations(this.listed()),
  );
  public readonly selectedConversation: Signal<MailConversation | undefined> = computed<MailConversation | undefined>(
    (): MailConversation | undefined => {
      const open: MailMessage | undefined = this.openMessage();
      return open === undefined
        ? undefined
        : this.rows().find((row: MailConversation): boolean =>
            row.messages.some(
              (message: MailMessageSummary): boolean => message.id === open.id && message.accountId === open.accountId,
            ),
          );
    },
  );
  public readonly heading: Signal<string> = computed<string>((): string => {
    const query: string = this.searchQuery();
    if (query !== '') {
      return `Results for “${query}”`;
    }
    if (this.isSearchActive()) {
      return 'Results';
    }
    const folder: MailFolder | undefined = this.selectedFolder();
    return folder === undefined ? 'All inboxes' : folder.name;
  });
  public readonly selectedFolder: Signal<MailFolder | undefined> = computed<MailFolder | undefined>(
    (): MailFolder | undefined => {
      const selection: MailboxSelection = this.chosen();
      return this.folderList().find(
        (folder: MailFolder): boolean =>
          folder.accountId === selection.folder?.accountId && folder.id === selection.folder.folderId,
      );
    },
  );
  /** Messages whose pictures the user chose to show this time. */
  public readonly imagesShown: Signal<ReadonlySet<string>>;

  private readonly accountList: WritableSignal<ReadonlyArray<ConnectedAccount>> = signal<
    ReadonlyArray<ConnectedAccount>
  >([]);
  private readonly folderList: WritableSignal<ReadonlyArray<MailFolder>> = signal<ReadonlyArray<MailFolder>>([]);
  private readonly chosen: WritableSignal<MailboxSelection> = signal<MailboxSelection>(unified);
  private readonly searchQuery: WritableSignal<string> = signal<string>('');
  private readonly messageList: WritableSignal<ReadonlyArray<MailMessageSummary>> = signal<
    ReadonlyArray<MailMessageSummary>
  >([]);
  private readonly openMessage: WritableSignal<MailMessage | undefined> = signal<MailMessage | undefined>(undefined);
  private readonly loading: WritableSignal<boolean> = signal<boolean>(false);
  private readonly opening: WritableSignal<boolean> = signal<boolean>(false);
  private readonly failure: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  private readonly isConversationView: WritableSignal<boolean> = signal<boolean>(true);
  private readonly shownImages: WritableSignal<ReadonlySet<string>> = signal<ReadonlySet<string>>(new Set<string>());
  private readonly subscriptions: Array<Unsubscribe> = [];
  private isStarted: boolean = false;
  private readonly searchFilters: WritableSignal<MailSearchFilters | undefined> = signal<MailSearchFilters | undefined>(
    undefined,
  );
  private readonly searchScope: WritableSignal<SearchScope> = signal<SearchScope>(SearchScope.Everywhere);
  /** What the accounts' own searches found for the search showing. */
  private readonly serverHits: WritableSignal<ReadonlyArray<MailMessageSummary>> = signal<
    ReadonlyArray<MailMessageSummary>
  >([]);
  private readonly searchingServer: WritableSignal<boolean> = signal<boolean>(false);
  private readonly partial: WritableSignal<boolean> = signal<boolean>(false);
  private searches: number = 0;
  /** Whether a search (words or filters) is showing. */
  public readonly isSearchActive: Signal<boolean> = computed<boolean>(
    (): boolean => this.searchQuery() !== '' || this.searchFilters() !== undefined,
  );
  /** Whether the accounts are being searched, after the mail here was. */
  public readonly isSearchingServer: Signal<boolean> = this.searchingServer.asReadonly();
  /** Whether an account couldn't be searched, so only its mail on this computer was. */
  public readonly isSearchPartial: Signal<boolean> = this.partial.asReadonly();
  /** The messages listed: those kept here, and during a search those the accounts found too. */
  private readonly listed: Signal<ReadonlyArray<MailMessageSummary>> = computed<ReadonlyArray<MailMessageSummary>>(
    (): ReadonlyArray<MailMessageSummary> => {
      const hits: ReadonlyArray<MailMessageSummary> = this.serverHits();
      if (hits.length === 0) {
        return this.messageList();
      }
      const seen: Set<string> = new Set<string>(
        this.messageList().map((message: MailMessageSummary): string => `${message.accountId}/${message.id}`),
      );
      return [
        ...this.messageList(),
        ...hits.filter((message: MailMessageSummary): boolean => !seen.has(`${message.accountId}/${message.id}`)),
      ].sort((a: MailMessageSummary, b: MailMessageSummary): number => b.receivedAt.localeCompare(a.receivedAt));
    },
  );
  private readonly limit: WritableSignal<number> = signal<number>(pageSize);
  private readonly loadingOlder: WritableSignal<boolean> = signal<boolean>(false);
  private readonly atEnd: WritableSignal<boolean> = signal<boolean>(false);
  /** Whether older mail is being fetched. */
  public readonly isLoadingOlder: Signal<boolean> = this.loadingOlder.asReadonly();
  /** Whether the folder's oldest mail is listed. */
  public readonly isAtEnd: Signal<boolean> = this.atEnd.asReadonly();

  public constructor(
    private readonly bridge: OrbitBridge,
    private readonly toasts: PebbleToasts,
  ) {
    this.accounts = this.accountList.asReadonly();
    this.folders = this.folderList.asReadonly();
    this.selection = this.chosen.asReadonly();
    this.query = this.searchQuery.asReadonly();
    this.message = this.openMessage.asReadonly();
    this.isLoading = this.loading.asReadonly();
    this.isOpening = this.opening.asReadonly();
    this.error = this.failure.asReadonly();
    this.conversationView = this.isConversationView.asReadonly();
    this.imagesShown = this.shownImages.asReadonly();
  }

  public async start(): Promise<void> {
    if (this.isStarted) {
      return;
    }
    this.isStarted = true;
    this.subscriptions.push(
      this.bridge.accounts.onChanged((accounts: ReadonlyArray<ConnectedAccount>): void => {
        this.accountList.set(accounts);
      }),
      this.bridge.mail.onChanged((): void => {
        void this.reload();
      }),
    );
    this.accountList.set(await this.bridge.accounts.list());
    await this.reload();
  }

  public ngOnDestroy(): void {
    for (const unsubscribe of this.subscriptions) {
      unsubscribe();
    }
  }

  /** Reloads the folders and the messages shown, keeping the open message if it is still there. */
  public async reload(): Promise<void> {
    this.loading.set(true);
    try {
      this.folderList.set(await this.bridge.mail.listFolders());
      this.messageList.set(await this.fetchMessages());
      this.failure.set(undefined);
    } catch {
      this.failure.set('Orbit could not load your mail. Check your connection, then try again.');
    } finally {
      this.loading.set(false);
    }
  }

  public async selectUnified(): Promise<void> {
    this.restartPaging();
    this.endSearch();
    this.chosen.set(unified);
    this.openMessage.set(undefined);
    await this.reload();
  }

  public async selectFolder(folder: MailFolder): Promise<void> {
    this.restartPaging();
    this.endSearch();
    this.chosen.set({ kind: MailboxKind.Folder, folder: { accountId: folder.accountId, folderId: folder.id } });
    this.openMessage.set(undefined);
    await this.reload();
  }

  /**
   * Searches: the mail kept here at once, then the accounts themselves, adding what they find.
   * @param query The words.
   * @param options Where to look, and the filters.
   */
  public async search(query: string, options: SearchOptions = {}): Promise<void> {
    this.restartPaging();
    this.searchQuery.set(query.trim());
    this.searchFilters.set(hasFilters(options.filters) ? options.filters : undefined);
    this.searchScope.set(options.scope ?? SearchScope.Everywhere);
    this.openMessage.set(undefined);
    this.serverHits.set([]);
    this.partial.set(false);
    await this.reload();
    const request: SearchMailRequest | undefined = this.searchRequest();
    if (request !== undefined) {
      await this.searchAccounts(request);
    }
  }

  /**
   * Lists more of the mailbox as the user nears the end: more of what is kept here, then older
   * mail fetched from the account a page at a time, until its oldest.
   */
  public async showMore(): Promise<void> {
    if (this.loadingOlder() || this.atEnd() || this.isSearchActive()) {
      return;
    }
    if (this.messageList().length >= this.limit()) {
      this.limit.set(this.limit() + pageSize);
      await this.reload();
      return;
    }
    this.loadingOlder.set(true);
    try {
      const folder: MailFolderRef | undefined = this.chosen().folder;
      // Services give fifty at a time; a few pages fill the next stretch of the list.
      for (let page: number = 0; page < pagesPerStretch && !this.atEnd(); page++) {
        const result: LoadOlderResult = await this.bridge.mail.loadOlder(folder === undefined ? {} : { folder });
        this.atEnd.set(result.isAtEnd);
      }
      this.limit.set(this.limit() + pageSize);
      await this.reload();
    } catch {
      this.toasts.show('Orbit could not fetch older mail. Check your connection, then try again.', Intent.Danger);
    } finally {
      this.loadingOlder.set(false);
    }
  }

  public setConversationView(on: boolean): void {
    this.isConversationView.set(on);
  }

  /**
   * Opens a message in the reading pane, and marks it read.
   * @param summary The message.
   */
  public async open(summary: MailMessageSummary): Promise<void> {
    this.opening.set(true);
    try {
      const message: MailMessage = await this.bridge.mail.getMessage({
        accountId: summary.accountId,
        messageId: summary.id,
      });
      this.openMessage.set(message);
      if (!message.isRead) {
        await this.bridge.mail.markRead({ accountId: message.accountId, messageId: message.id, isRead: true });
        this.openMessage.set({ ...message, isRead: true });
      }
    } catch {
      this.toasts.show('Orbit could not open that message.', Intent.Danger);
    } finally {
      this.opening.set(false);
    }
  }

  public async openNext(): Promise<void> {
    await this.openAt(1);
  }

  public async openPrevious(): Promise<void> {
    await this.openAt(-1);
  }

  public async toggleFlag(): Promise<void> {
    const message: MailMessage | undefined = this.openMessage();
    if (message !== undefined) {
      await this.act(
        async (): Promise<void> => {
          await this.bridge.mail.flag({
            accountId: message.accountId,
            messageId: message.id,
            isFlagged: !message.isFlagged,
          });
          this.openMessage.set({ ...message, isFlagged: !message.isFlagged });
        },
        message.isFlagged ? 'Flag removed' : 'Flagged',
      );
    }
  }

  public async markUnread(): Promise<void> {
    const message: MailMessage | undefined = this.openMessage();
    if (message !== undefined) {
      await this.act(async (): Promise<void> => {
        await this.bridge.mail.markRead({ accountId: message.accountId, messageId: message.id, isRead: false });
        this.openMessage.set(undefined);
      }, 'Marked as unread');
    }
  }

  public async archive(): Promise<void> {
    const message: MailMessage | undefined = this.openMessage();
    if (message !== undefined) {
      await this.leave(
        message,
        async (): Promise<void> => {
          await this.bridge.mail.archive({ accountId: message.accountId, messageId: message.id });
        },
        'Archived',
        'Orbit could not archive that message, so it stays here. Check your connection, then try again.',
      );
    }
  }

  public async remove(): Promise<void> {
    const message: MailMessage | undefined = this.openMessage();
    if (message !== undefined) {
      await this.leave(
        message,
        async (): Promise<void> => {
          await this.bridge.mail.delete({ accountId: message.accountId, messageId: message.id });
        },
        'Deleted',
        'Orbit could not delete that message, so it stays here. Check your connection, then try again.',
      );
    }
  }

  /**
   * Puts a label on the open message, or takes it off (Gmail).
   * @param change The label, and whether it should be on.
   */
  public async setLabel(change: LabelChange): Promise<void> {
    const message: MailMessage | undefined = this.openMessage();
    if (message === undefined) {
      return;
    }
    const name: string =
      this.folderList().find((folder: MailFolder): boolean => folder.id === change.folderId)?.name ?? 'the label';
    try {
      await this.bridge.mail.setLabel({ accountId: message.accountId, messageId: message.id, ...change });
    } catch {
      this.toasts.show(`Orbit could not change the label ${name}. Try again in a moment.`, Intent.Danger);
      return;
    }
    const others: ReadonlyArray<MailFolderId> = (message.labelIds ?? []).filter(
      (id: MailFolderId): boolean => id !== change.folderId,
    );
    this.openMessage.set({ ...message, labelIds: change.isApplied ? [...others, change.folderId] : others });
    this.toasts.show(change.isApplied ? `Labelled ${name}` : `Took off ${name}`, Intent.Neutral);
  }

  /**
   * One account's folders.
   * @param accountId The account.
   * @returns Returns them, in order.
   */
  public foldersOf(accountId: AccountId): ReadonlyArray<MailFolder> {
    return this.folderList().filter((folder: MailFolder): boolean => folder.accountId === accountId);
  }

  /** Shows the open message's pictures this once. */
  public showImages(): void {
    const message: MailMessage | undefined = this.openMessage();
    if (message !== undefined) {
      this.shownImages.set(new Set<string>([...this.shownImages(), message.id]));
    }
  }

  /** Shows pictures from the open message's sender, now and in future. */
  public async alwaysShowImages(): Promise<void> {
    const message: MailMessage | undefined = this.openMessage();
    if (message !== undefined) {
      await this.act(async (): Promise<void> => {
        await this.bridge.mail.allowSenderImages({ address: message.from.address });
        this.openMessage.set({ ...message, remoteImagesAllowed: true });
      }, `Pictures from ${message.from.address} will show`);
    }
  }

  public async saveAttachment(attachment: MailAttachment): Promise<void> {
    const message: MailMessage | undefined = this.openMessage();
    if (message === undefined) {
      return;
    }
    try {
      const saved: SavedAttachment = await this.bridge.mail.saveAttachment({
        accountId: message.accountId,
        messageId: message.id,
        attachmentId: attachment.id,
      });
      this.toasts.show(`Saved ${saved.fileName} to Downloads`, Intent.Success);
    } catch {
      this.toasts.show(`Orbit could not save ${attachment.name}.`, Intent.Danger);
    }
  }

  /** Adds the open message's invitation to the calendar, without answering it. */
  public async addInvitation(): Promise<void> {
    const ref: MessageRef | undefined = this.openRef();
    if (ref === undefined) {
      return;
    }
    try {
      const added: AddedInvitation = await this.bridge.mail.addInvitation(ref);
      if (added.isCancelled) {
        this.toasts.show(
          `${added.title || 'The meeting'} was cancelled and removed from your calendar`,
          Intent.Neutral,
        );
      } else {
        this.toasts.show(
          added.isNew ? `Added ${added.title} to your calendar` : `${added.title} is already in your calendar`,
          Intent.Success,
        );
      }
    } catch {
      this.toasts.show('Orbit could not add the invitation to your calendar.', Intent.Danger);
    }
  }

  /**
   * Answers the open message's invitation, which tells its organiser. The buttons that call this
   * say so, so pressing one is the user's approval of the reply.
   * @param response The answer.
   */
  public async answerInvitation(response: InvitationResponse): Promise<void> {
    const ref: MessageRef | undefined = this.openRef();
    if (ref === undefined) {
      return;
    }
    const verb: string =
      response === InvitationResponse.Accept
        ? 'Accepted'
        : response === InvitationResponse.Tentative
          ? 'Tentatively accepted'
          : 'Declined';
    try {
      const answer: InvitationAnswer = await this.bridge.mail.answerInvitation({ ...ref, response });
      this.toasts.show(
        answer.repliedTo === undefined
          ? `${verb} ${answer.title}. Your calendar tells the organiser.`
          : `${verb} ${answer.title}. Your reply was sent to ${answer.repliedTo}.`,
        Intent.Success,
      );
    } catch {
      this.toasts.show('Orbit could not answer the invitation.', Intent.Danger);
    }
  }

  /** Makes a to-do from the open message. */
  public async createTodo(): Promise<void> {
    const ref: MessageRef | undefined = this.openRef();
    if (ref === undefined) {
      return;
    }
    try {
      const created: CopiedMessage = await this.bridge.mail.createTodo(ref);
      this.toasts.show(`Added the to-do “${created.title}”`, Intent.Success);
    } catch {
      this.toasts.show('Orbit could not make a to-do from this email.', Intent.Danger);
    }
  }

  /** Saves the open message as a note. */
  public async saveToNotes(): Promise<void> {
    const ref: MessageRef | undefined = this.openRef();
    if (ref === undefined) {
      return;
    }
    try {
      const created: CopiedMessage = await this.bridge.mail.saveToNotes(ref);
      this.toasts.show(`Saved “${created.title}” to notes`, Intent.Success);
    } catch {
      this.toasts.show('Orbit could not save this email to notes.', Intent.Danger);
    }
  }

  /**
   * Sends what the user wrote. The compose window waits for this, and stays open when it fails.
   * @param mail What was written.
   * @returns Returns whether it was sent and, if not, why.
   */
  public async send(mail: OutgoingMail): Promise<MailSendResult> {
    const result: MailSendResult = await this.bridge.mail.send(mail);
    if (result.isSent) {
      this.toasts.show('Message sent', Intent.Success);
    }
    return result;
  }

  public async suggestAddresses(query: string): Promise<ReadonlyArray<MailAddress>> {
    try {
      return await this.bridge.mail.suggestAddresses({ query: query.slice(0, 320), limit: 8 });
    } catch {
      return [];
    }
  }

  public async autosaveDraft(request: DraftSaveRequest): Promise<DraftSaveResult | undefined> {
    try {
      return await this.bridge.mail.autosaveDraft(request);
    } catch {
      return undefined;
    }
  }

  public async discardDraft(draft: DraftRef): Promise<void> {
    try {
      await this.bridge.mail.discardDraft(draft);
    } catch {
      this.toasts.show('Orbit could not delete the draft from your account; it is still in Drafts.', Intent.Warning);
    }
  }

  /** The messages being written when Orbit last closed; none when they can't be read. */
  public async loadUnsent(): Promise<ReadonlyArray<UnsentDraft>> {
    try {
      return await this.bridge.mail.listUnsent();
    } catch {
      return [];
    }
  }

  /** How the user likes to write mail; the defaults when it can't be read. */
  public async loadComposeSettings(): Promise<ComposeSettings> {
    try {
      return await this.bridge.mail.getComposeSettings();
    } catch {
      return { isReplyBelowQuote: false };
    }
  }

  /** Every account's signature; none when they can't be read. */
  public async loadSignatures(): Promise<ReadonlyArray<MailSignature>> {
    try {
      return await this.bridge.mail.listSignatures();
    } catch {
      return [];
    }
  }

  public async stageAttachment(file: File): Promise<StagedAttachment> {
    const bytes: Uint8Array = await readFileBytes(file);
    return this.bridge.mail.stageAttachment({
      name: file.name,
      contentType: file.type === '' ? 'application/octet-stream' : file.type,
      bytes,
    });
  }

  public async discardAttachment(id: StagedAttachmentId): Promise<void> {
    try {
      await this.bridge.mail.discardAttachment({ id });
    } catch {
      // The main process lets go of staged files after a day in any case.
    }
  }

  /**
   * Keeps what the user wrote in the account's Drafts folder.
   * @param mail What was written.
   * @returns Returns `false` when it couldn't be saved; the compose window then stays open.
   */
  public async saveDraft(mail: OutgoingMail): Promise<boolean> {
    try {
      await this.bridge.mail.saveDraft(mail);
      this.toasts.show('Draft saved', Intent.Neutral);
      return true;
    } catch {
      return false;
    }
  }

  public async refresh(): Promise<void> {
    this.loading.set(true);
    try {
      await this.bridge.mail.refresh();
    } catch {
      this.toasts.show('Orbit could not reach your mail.', Intent.Danger);
    }
    await this.reload();
  }

  public async reconnect(account: ConnectedAccount): Promise<void> {
    const result: SignInResult = await this.bridge.accounts.reconnect({ accountId: account.id });
    const succeeded: boolean = result.outcome === SignInOutcome.Reconnected || result.outcome === SignInOutcome.Added;
    this.toasts.show(result.message, succeeded ? Intent.Success : Intent.Warning);
  }

  /**
   * The account a message came to.
   * @param message The message.
   * @returns Returns the account, if it is still connected.
   */
  public accountOf(message: MailMessageSummary | undefined): Account | undefined {
    return this.accountList().find((account: ConnectedAccount): boolean => account.id === message?.accountId);
  }

  private async fetchMessages(): Promise<ReadonlyArray<MailMessageSummary>> {
    const search: SearchMailRequest | undefined = this.searchRequest();
    if (search !== undefined) {
      return this.bridge.mail.search(search);
    }
    const selection: MailboxSelection = this.chosen();
    const limit: number = this.limit();
    return this.bridge.mail.listMessages(
      selection.folder === undefined ? { limit } : { folder: selection.folder, limit },
    );
  }

  // The search showing, as the bridge takes it, scoped to the folder or account showing.
  private searchRequest(): SearchMailRequest | undefined {
    if (!this.isSearchActive()) {
      return undefined;
    }
    const folder: MailFolderRef | undefined = this.chosen().folder;
    const filters: MailSearchFilters | undefined = this.searchFilters();
    return {
      query: this.searchQuery(),
      limit: pageSize,
      ...(filters === undefined ? {} : { filters }),
      ...(folder !== undefined && this.searchScope() === SearchScope.Folder ? { folder } : {}),
      ...(folder !== undefined && this.searchScope() === SearchScope.Account ? { accountId: folder.accountId } : {}),
    };
  }

  // Only the latest search's answer is shown, however the answers arrive.
  private async searchAccounts(request: SearchMailRequest): Promise<void> {
    const search: number = ++this.searches;
    this.searchingServer.set(true);
    try {
      const result: ServerSearchResult = await this.bridge.mail.searchServer(request);
      if (search === this.searches) {
        this.serverHits.set(result.messages);
        this.partial.set(result.isPartial);
      }
    } catch {
      if (search === this.searches) {
        this.partial.set(true);
      }
    } finally {
      if (search === this.searches) {
        this.searchingServer.set(false);
      }
    }
  }

  private endSearch(): void {
    this.searches++;
    this.searchQuery.set('');
    this.searchFilters.set(undefined);
    this.serverHits.set([]);
    this.partial.set(false);
    this.searchingServer.set(false);
  }

  private restartPaging(): void {
    this.limit.set(pageSize);
    this.atEnd.set(false);
  }

  private async openAt(step: number): Promise<void> {
    const rows: ReadonlyArray<MailConversation> = this.rows();
    const current: MailConversation | undefined = this.selectedConversation();
    const index: number = current === undefined ? (step > 0 ? -1 : rows.length) : rows.indexOf(current);
    const next: MailConversation | undefined = rows[index + step];
    if (next !== undefined) {
      await this.open(next.latest);
    }
  }

  private async act(change: () => Promise<void>, done: string): Promise<void> {
    try {
      await change();
      this.toasts.show(done, Intent.Neutral);
    } catch {
      this.toasts.show('That did not work. Try again in a moment.', Intent.Danger);
    }
  }

  // Archiving or deleting moves on to the next message, as mail apps do. The row goes only once the
  // change worked, so a failure leaves the message where it was, open, with the reason.
  private async leave(message: MailMessage, change: () => Promise<void>, done: string, failed: string): Promise<void> {
    const rows: ReadonlyArray<MailConversation> = this.rows();
    const current: MailConversation | undefined = this.selectedConversation();
    const after: MailConversation | undefined = current === undefined ? undefined : rows[rows.indexOf(current) + 1];
    try {
      await change();
    } catch {
      this.toasts.show(failed, Intent.Danger);
      return;
    }
    this.toasts.show(done, Intent.Neutral);
    this.openMessage.set(undefined);
    this.messageList.set(
      this.messageList().filter((summary: MailMessageSummary): boolean => summary.id !== message.id),
    );
    if (after !== undefined) {
      await this.open(after.latest);
    }
  }

  /**
   * The folder with a role in an account, such as its Drafts.
   * @param role The role.
   * @returns Returns the folder, if there is one.
   */
  public folderWithRole(role: MailFolderRole): MailFolder | undefined {
    const accountId: string | undefined = this.openMessage()?.accountId ?? this.chosen().folder?.accountId;
    return this.folderList().find(
      (folder: MailFolder): boolean =>
        folder.role === role && (accountId === undefined || folder.accountId === accountId),
    );
  }

  private openRef(): MessageRef | undefined {
    const message: MailMessage | undefined = this.openMessage();
    return message === undefined ? undefined : { accountId: message.accountId, messageId: message.id };
  }
}
