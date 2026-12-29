import { MailCategory } from '@shared/mail/mail-category';
import type { MailChange } from '@shared/mail/mail-change';
import type { OutboxNotice } from '@shared/mail/outbox-notice';
import type { AttachmentPreview } from '@shared/mail/attachment-preview';
import type { AttachmentRequest } from '@shared/mail/attachment-request';
import type { SaveAsResult } from '@shared/mail/save-as-result';
import type { SavedAttachments } from '@shared/mail/saved-attachments';
import type { OpenAttachmentResult } from '@shared/mail/open-attachment-result';
import type { AttachmentProgress } from '@shared/mail/attachment-progress';
import type { MailAttachmentId } from '@shared/mail/mail-attachment-id';
import type { AttachmentTransfer } from './attachment-transfer';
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
import { BulkAction } from '@shared/mail/bulk-action';
import type { BulkMailResult } from '@shared/mail/bulk-mail-result';
import type { MailMessageId } from '@shared/mail/mail-message-id';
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
import type { ListView } from './list-view';
import type { UndoMove } from './undo-move';
import { rowKey } from './row-key';
import type { InlineImage } from '@shared/mail/inline-image';
import { MailBodyKind } from '@shared/mail/mail-body-kind';
import { isAccountId } from '@shared/accounts/is-account-id';
import { isMailMessageId } from '@shared/mail/is-mail-message-id';
import { chunksOf } from './chunks-of';
import { FolderAction } from '@shared/mail/folder-action';
import type { FolderActionResult } from '@shared/mail/folder-action-result';
import type { MoveChange } from './move-change';
import { MailActionRefusedError } from './mail-action-refused-error';
import type { SearchOptions } from './search-options';
import { SearchScope } from './search-scope';
import { hasFilters } from './has-filters';
import { readFileBytes } from './read-file-bytes';
import { MailboxKind } from './mailbox-kind';
import type { MailboxSelection } from './mailbox-selection';
import { singleConversations } from './single-conversations';

const bulkVerbs: ReadonlyMap<BulkAction, string> = new Map<BulkAction, string>([
  [BulkAction.Archive, 'Archived'],
  [BulkAction.Delete, 'Deleted'],
  [BulkAction.Move, 'Moved'],
  [BulkAction.MarkRead, 'Marked as read'],
  [BulkAction.MarkUnread, 'Marked as unread'],
  [BulkAction.Flag, 'Flagged'],
  [BulkAction.Unflag, 'Took the flag off'],
  [BulkAction.Junk, 'Moved to Junk'],
  [BulkAction.NotJunk, 'Moved to the inbox'],
  [BulkAction.ReportPhishing, 'Reported and moved to Junk'],
]);

/** Where pinned rows are kept between launches. */
const pinnedKey: string = 'orbit.mail.pinned';

// What was pinned last time; anything unreadable starts with nothing pinned.
function readPins(): ReadonlySet<string> {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(pinnedKey) ?? '[]');
    return new Set<string>(
      Array.isArray(kept) ? kept.filter((key: unknown): key is string => typeof key === 'string').slice(0, 500) : [],
    );
  } catch {
    return new Set<string>();
  }
}

function isSameMessage(
  one: Pick<MailMessageSummary, 'accountId' | 'id'>,
  other: Pick<MailMessageSummary, 'accountId' | 'id'>,
): boolean {
  return one.id === other.id && one.accountId === other.accountId;
}

/** Where the inbox tab chosen is kept between launches. */
const categoryKey: string = 'orbit.mail.inboxTab';

/** The inbox tabs in the order the services show them. */
const categoryOrder: ReadonlyArray<MailCategory> = [
  MailCategory.Focused,
  MailCategory.Other,
  MailCategory.Primary,
  MailCategory.Social,
  MailCategory.Promotions,
  MailCategory.Updates,
  MailCategory.Forums,
];

function readCategory(): MailCategory | undefined {
  try {
    const kept: string | null = localStorage.getItem(categoryKey);
    return categoryOrder.find((category: MailCategory): boolean => category === kept);
  } catch {
    return undefined;
  }
}

// The tab a message the service didn't sort shows under: the first, where mail from people goes.
function isInTab(message: MailMessageSummary, tab: MailCategory): boolean {
  if (message.category !== undefined) {
    return message.category === tab;
  }
  return tab === MailCategory.Primary || tab === MailCategory.Focused;
}

/** The most messages the service takes in one request. */
const batchLimit: number = 1000;

function plural(count: number): string {
  return count === 1 ? '1 message' : `${String(count)} messages`;
}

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
  /**
   * The message the reading pane is about: the one being opened while it loads, else the open one.
   * While the clicked message loads, the previous one is still in `message`, so anything that acts
   * on "the email the user is looking at" (the assistant's Ask) reads this instead.
   */
  public readonly shownMessage: Signal<MailMessageSummary | undefined>;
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
    (): ReadonlyArray<MailConversation> => {
      const rows: ReadonlyArray<MailConversation> = this.isConversationView()
        ? groupConversations(this.viewed())
        : singleConversations(this.viewed());
      // Grouping puts the newest first, so the order is turned round after it; pinned rows lead.
      const ordered: ReadonlyArray<MailConversation> = this.listView().isOldestFirst ? [...rows].reverse() : rows;
      const pinned: ReadonlySet<string> = this.pins();
      const isPinned: (row: MailConversation) => boolean = (row: MailConversation): boolean =>
        row.messages.some((message: MailMessageSummary): boolean => pinned.has(`${message.accountId}/${message.id}`));
      return pinned.size === 0
        ? ordered
        : [...ordered.filter(isPinned), ...ordered.filter((row: MailConversation): boolean => !isPinned(row))];
    },
  );
  /** The rows chosen for acting on together, by their newest message. */
  public readonly selectedRows: Signal<ReadonlySet<string>>;
  public readonly selectionCount: Signal<number> = computed<number>((): number => this.selectedMessages().length);
  /** How the list is narrowed and ordered on screen. */
  public readonly view: Signal<ListView>;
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
  /** The open message's own pictures, by content id (lower case), as `data:` addresses. */
  public readonly inlineImages: Signal<ReadonlyMap<string, string>>;
  /** The open message's whole conversation, oldest first, the user's own replies among them. */
  public readonly thread: Signal<ReadonlyArray<MailMessageSummary>>;
  /** The mail services can't be reached. */
  public readonly isOffline: Signal<boolean>;
  /** Rows kept at the top, by account and message id. */
  public readonly pinned: Signal<ReadonlySet<string>>;
  /** Changes made offline, waiting to go. */
  public readonly waiting: Signal<number>;
  /** Attachments being fetched, by id, with how far each has got. */
  public readonly transfers: Signal<ReadonlyMap<MailAttachmentId, AttachmentTransfer>>;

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
  /** The message last asked to open, until it has opened or failed to. */
  private readonly requested: WritableSignal<Pick<MailMessageSummary, 'accountId' | 'id'> | undefined> = signal<
    Pick<MailMessageSummary, 'accountId' | 'id'> | undefined
  >(undefined);
  private readonly loading: WritableSignal<boolean> = signal<boolean>(false);
  private readonly opening: WritableSignal<boolean> = signal<boolean>(false);
  private readonly failure: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  private readonly isConversationView: WritableSignal<boolean> = signal<boolean>(true);
  private readonly shownImages: WritableSignal<ReadonlySet<string>> = signal<ReadonlySet<string>>(new Set<string>());
  private readonly ownPictures: WritableSignal<ReadonlyMap<string, string>> = signal<ReadonlyMap<string, string>>(
    new Map<string, string>(),
  );
  private readonly threadList: WritableSignal<ReadonlyArray<MailMessageSummary>> = signal<
    ReadonlyArray<MailMessageSummary>
  >([]);
  private readonly offline: WritableSignal<boolean> = signal<boolean>(false);
  /** Rows kept at the top, by account and message; kept on this computer. */
  private readonly pins: WritableSignal<ReadonlySet<string>> = signal<ReadonlySet<string>>(readPins());
  private readonly waitingCount: WritableSignal<number> = signal<number>(0);
  private readonly transferList: WritableSignal<ReadonlyMap<MailAttachmentId, AttachmentTransfer>> = signal<
    ReadonlyMap<MailAttachmentId, AttachmentTransfer>
  >(new Map<MailAttachmentId, AttachmentTransfer>());
  private readonly subscriptions: Array<Unsubscribe> = [];
  private isStarted: boolean = false;
  private readonly selected: WritableSignal<ReadonlySet<string>> = signal<ReadonlySet<string>>(new Set<string>());
  private selectionAnchor: string | undefined = undefined;
  /** The moves the last Undo offered would put back, for Z. */
  private lastMoves: ReadonlyArray<UndoMove> = [];
  private readonly listView: WritableSignal<ListView> = signal<ListView>({
    isUnreadOnly: false,
    isFlaggedOnly: false,
    isWithAttachmentsOnly: false,
    isOldestFirst: false,
  });
  private readonly chosenCategory: WritableSignal<MailCategory | undefined> = signal<MailCategory | undefined>(
    readCategory(),
  );
  /**
   * The inbox tabs the services sorted the listed mail into (Outlook's Focused and Other, Gmail's
   * Primary, Social, Promotions…); none outside an inbox, during a search, or where nothing is sorted.
   */
  public readonly categories: Signal<ReadonlyArray<MailCategory>> = computed<ReadonlyArray<MailCategory>>(
    (): ReadonlyArray<MailCategory> => {
      const folder: MailFolder | undefined = this.selectedFolder();
      if (this.isSearchActive() || (folder !== undefined && folder.role !== MailFolderRole.Inbox)) {
        return [];
      }
      const present: Set<MailCategory> = new Set<MailCategory>();
      for (const message of this.listed()) {
        if (message.category !== undefined) {
          present.add(message.category);
        }
      }
      if (present.has(MailCategory.Other)) {
        present.add(MailCategory.Focused);
      }
      if (
        [...present].some(
          (category: MailCategory): boolean => category !== MailCategory.Focused && category !== MailCategory.Other,
        )
      ) {
        present.add(MailCategory.Primary);
      }
      return categoryOrder.filter((category: MailCategory): boolean => present.has(category));
    },
  );
  /** The inbox tab showing, or `undefined` for all of them. */
  public readonly category: Signal<MailCategory | undefined> = computed<MailCategory | undefined>(
    (): MailCategory | undefined => {
      const chosen: MailCategory | undefined = this.chosenCategory();
      return chosen !== undefined && this.categories().includes(chosen) ? chosen : undefined;
    },
  );
  /** The listed messages, narrowed as the view asks. */
  private readonly viewed: Signal<ReadonlyArray<MailMessageSummary>> = computed<ReadonlyArray<MailMessageSummary>>(
    (): ReadonlyArray<MailMessageSummary> => {
      const view: ListView = this.listView();
      const tab: MailCategory | undefined = this.category();
      const kept: ReadonlyArray<MailMessageSummary> = this.listed().filter(
        (message: MailMessageSummary): boolean =>
          (!view.isUnreadOnly || !message.isRead) &&
          (!view.isFlaggedOnly || message.isFlagged) &&
          (!view.isWithAttachmentsOnly || message.hasAttachments) &&
          (tab === undefined || isInTab(message, tab)),
      );
      return kept;
    },
  );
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
    this.shownMessage = computed<MailMessageSummary | undefined>((): MailMessageSummary | undefined => {
      const open: MailMessage | undefined = this.openMessage();
      const wanted: Pick<MailMessageSummary, 'accountId' | 'id'> | undefined = this.requested();
      if (wanted === undefined || (open?.id === wanted.id && open.accountId === wanted.accountId)) {
        return open;
      }
      // Never the previous message: if the one loading is not listed, there is nothing to name yet.
      return [
        ...this.rows().flatMap((row: MailConversation): ReadonlyArray<MailMessageSummary> => row.messages),
        ...this.threadList(),
      ].find(
        (message: MailMessageSummary): boolean => message.id === wanted.id && message.accountId === wanted.accountId,
      );
    });
    this.isLoading = this.loading.asReadonly();
    this.isOpening = this.opening.asReadonly();
    this.error = this.failure.asReadonly();
    this.conversationView = this.isConversationView.asReadonly();
    this.imagesShown = this.shownImages.asReadonly();
    this.inlineImages = this.ownPictures.asReadonly();
    this.thread = this.threadList.asReadonly();
    this.transfers = this.transferList.asReadonly();
    this.isOffline = this.offline.asReadonly();
    this.pinned = this.pins.asReadonly();
    this.waiting = this.waitingCount.asReadonly();
    this.selectedRows = this.selected.asReadonly();
    this.view = this.listView.asReadonly();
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
      this.bridge.mail.onAttachmentProgress((progress: AttachmentProgress): void => {
        this.onProgress(progress);
      }),
      this.bridge.mail.onChanged((change: MailChange): void => {
        this.offline.set(change.isOffline === true);
        this.waitingCount.set(change.waiting ?? 0);
        void this.reload();
      }),
      this.bridge.mail.onOutboxRefused((notice: OutboxNotice): void => {
        this.toasts.show(notice.text, Intent.Warning);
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
  public async open(summary: Pick<MailMessageSummary, 'accountId' | 'id'>): Promise<void> {
    const request: Pick<MailMessageSummary, 'accountId' | 'id'> = { accountId: summary.accountId, id: summary.id };
    this.opening.set(true);
    this.requested.set(request);
    try {
      const message: MailMessage = await this.bridge.mail.getMessage({
        accountId: summary.accountId,
        messageId: summary.id,
      });
      // A later click is already loading another message; this one, arriving late, never replaces it.
      if (this.requested() !== request) {
        return;
      }
      this.ownPictures.set(new Map<string, string>());
      this.openMessage.set(message);
      void this.loadOwnPictures(message);
      void this.loadThread(message);
      if (!message.isRead) {
        await this.bridge.mail.markRead({ accountId: message.accountId, messageId: message.id, isRead: true });
        const open: MailMessage | undefined = this.openMessage();
        if (open !== undefined && isSameMessage(open, message)) {
          this.openMessage.set({ ...open, isRead: true });
        }
      }
    } catch {
      if (this.requested() === request) {
        this.toasts.show('Orbit could not open that message.', Intent.Danger);
      }
    } finally {
      // Otherwise a later click is still loading its message, and that is the one shown.
      if (this.requested() === request) {
        this.opening.set(false);
        this.requested.set(undefined);
      }
    }
  }

  /**
   * Opens a message named from outside the list, as a clicked notification does. Ids that aren't
   * a message's are turned away by the main process, so a made-up link opens nothing.
   * @param accountId The account, as given.
   * @param messageId The message, as given.
   */
  public async openById(accountId: string, messageId: string): Promise<void> {
    if (!isAccountId(accountId) || !isMailMessageId(messageId)) {
      return;
    }
    await this.open({ accountId, id: messageId });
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
        async (): Promise<UndoMove | undefined> => this.moveOne(message, BulkAction.Archive),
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
        async (): Promise<UndoMove | undefined> => this.moveOne(message, BulkAction.Delete),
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

  public setView(view: ListView): void {
    this.listView.set(view);
  }

  /**
   * Shows one inbox tab, or all of them; kept for next time.
   * @param category The tab, or `undefined` for all.
   */
  public setCategory(category: MailCategory | undefined): void {
    this.chosenCategory.set(category);
    try {
      if (category === undefined) {
        localStorage.removeItem(categoryKey);
      } else {
        localStorage.setItem(categoryKey, category);
      }
    } catch {
      // Kept for this run only.
    }
  }

  /**
   * Adds a row to the selection, or takes it out (⌘-click).
   * @param row The row.
   */
  public toggleSelected(row: MailConversation): void {
    const key: string = rowKey(row);
    const next: Set<string> = new Set<string>(this.selected());
    if (!next.delete(key)) {
      next.add(key);
    }
    this.selectionAnchor = key;
    this.selected.set(next);
  }

  /**
   * Selects every row from the last one chosen to this one (⇧-click).
   * @param row The row.
   */
  public selectThrough(row: MailConversation): void {
    const rows: ReadonlyArray<MailConversation> = this.rows();
    const to: number = rows.indexOf(row);
    const from: number = rows.findIndex(
      (candidate: MailConversation): boolean => rowKey(candidate) === this.selectionAnchor,
    );
    const [start, end]: [number, number] = from < 0 ? [to, to] : [Math.min(from, to), Math.max(from, to)];
    const next: Set<string> = new Set<string>(this.selected());
    for (const candidate of rows.slice(start, end + 1)) {
      next.add(rowKey(candidate));
    }
    this.selected.set(next);
  }

  /** Selects every row listed (⌘A). */
  public selectAll(): void {
    this.selected.set(new Set<string>(this.rows().map(rowKey)));
  }

  public clearSelection(): void {
    this.selected.set(new Set<string>());
    this.selectionAnchor = undefined;
  }

  /** The messages of the selected rows, every message of a conversation included. */
  public selectedMessages(): ReadonlyArray<MailMessageSummary> {
    const keys: ReadonlySet<string> = this.selected();
    return this.rows()
      .filter((row: MailConversation): boolean => keys.has(rowKey(row)))
      .flatMap((row: MailConversation): ReadonlyArray<MailMessageSummary> => row.messages);
  }

  /**
   * Does one thing to the selected messages, or to the given ones, and offers to undo a move.
   * @param action What to do.
   * @param messages The messages; the selection when left out.
   * @param folderId Where to, for a move.
   */
  public async applyTo(
    action: BulkAction,
    messages: ReadonlyArray<MailMessageSummary> = this.selectedMessages(),
    folderId?: MailFolderId,
  ): Promise<void> {
    if (messages.length === 0) {
      return;
    }
    const byAccount: Map<AccountId, Array<MailMessageSummary>> = new Map<AccountId, Array<MailMessageSummary>>();
    for (const message of messages) {
      byAccount.set(message.accountId, [...(byAccount.get(message.accountId) ?? []), message]);
    }
    const undo: Array<UndoMove> = [];
    let failed: number = 0;
    const fromFolderId: MailFolderId | undefined = this.chosen().folder?.folderId;
    for (const [accountId, mine] of byAccount) {
      for (const batch of chunksOf(mine, batchLimit)) {
        try {
          const result: BulkMailResult = await this.bridge.mail.applyToMany({
            accountId,
            messageIds: batch.map((message: MailMessageSummary): MailMessageId => message.id),
            action,
            ...(folderId === undefined ? {} : { folderId }),
            ...(fromFolderId === undefined ? {} : { fromFolderId }),
          });
          failed += result.failed;
          if (result.moved.length > 0) {
            undo.push({ accountId, moved: result.moved, landedIn: folderId });
          }
        } catch {
          failed += batch.length;
        }
      }
    }
    this.clearSelection();
    const done: number = messages.length - failed;
    if (failed > 0) {
      this.toasts.show(
        `${String(failed)} of ${String(messages.length)} could not be changed. Check your connection, then try again.`,
        Intent.Warning,
      );
    } else if (undo.length > 0) {
      this.offerUndo(`${bulkVerbs.get(action) ?? 'Changed'} ${plural(done)}`, undo);
    } else {
      this.toasts.show(`${bulkVerbs.get(action) ?? 'Changed'} ${plural(done)}`, Intent.Neutral);
    }
    if (
      this.openMessage() !== undefined &&
      messages.some((message: MailMessageSummary): boolean => message.id === this.openMessage()?.id) &&
      undo.length > 0
    ) {
      this.openMessage.set(undefined);
    }
    await this.reload();
  }

  /**
   * Moves the selection, or else the open message, into a folder; only messages of the folder's
   * account can go there.
   * @param folder The folder.
   */
  public async moveTo(folder: MailFolder): Promise<void> {
    const message: MailMessage | undefined = this.openMessage();
    if (this.selected().size === 0 && message?.accountId === folder.accountId) {
      await this.leave(
        message,
        async (): Promise<UndoMove | undefined> => this.moveOne(message, BulkAction.Move, folder.id),
        `Moved to ${folder.name}`,
        'Orbit could not move that message, so it stays here. Check your connection, then try again.',
      );
      return;
    }
    const mine: ReadonlyArray<MailMessageSummary> = this.selectedMessages().filter(
      (candidate: MailMessageSummary): boolean => candidate.accountId === folder.accountId,
    );
    await this.applyTo(BulkAction.Move, mine, folder.id);
  }

  /** Moves the selection, or else the open message, to Junk. */
  public async junk(): Promise<void> {
    await this.moveByRole(BulkAction.Junk, 'Moved to Junk');
  }

  /**
   * Moves a message to Junk, reporting it to the account's service as phishing.
   * @param message The message the user was asked about, which may no longer be the open one.
   */
  public async reportPhishing(message: MailMessage): Promise<void> {
    await this.leave(
      message,
      async (): Promise<UndoMove | undefined> => this.moveOne(message, BulkAction.ReportPhishing),
      'Reported and moved to Junk',
      'Orbit could not report that message, so it stays here. Check your connection, then try again.',
    );
  }

  /** Moves the selection, or else the open message, out of Junk to the inbox. */
  public async notJunk(): Promise<void> {
    await this.moveByRole(BulkAction.NotJunk, 'Moved to the inbox');
  }

  /**
   * Makes a folder in an account, at the top level or inside another.
   * @param accountId The account.
   * @param name Its name.
   * @param parentId The folder it goes inside, if any.
   */
  public async createFolder(accountId: AccountId, name: string, parentId?: MailFolderId): Promise<void> {
    await this.changeFolders(
      async (): Promise<boolean> =>
        this.bridge.mail.createFolder({ accountId, name, ...(parentId === undefined ? {} : { parentId }) }),
      `Made ${name}`,
    );
  }

  public async renameFolder(folder: MailFolder, name: string): Promise<void> {
    await this.changeFolders(
      async (): Promise<boolean> =>
        this.bridge.mail.renameFolder({ folder: { accountId: folder.accountId, folderId: folder.id }, name }),
      `Renamed to ${name}`,
    );
  }

  /**
   * Moves a folder inside another of its account, or to the top level.
   * @param folder The folder.
   * @param parent Where it goes; `undefined` for the top level.
   */
  public async moveFolder(folder: MailFolder, parent: MailFolder | undefined): Promise<void> {
    await this.changeFolders(
      async (): Promise<boolean> =>
        this.bridge.mail.moveFolder({
          folder: { accountId: folder.accountId, folderId: folder.id },
          ...(parent === undefined ? {} : { parentId: parent.id }),
        }),
      parent === undefined ? `Moved ${folder.name} to the top` : `Moved ${folder.name} into ${parent.name}`,
    );
  }

  public async deleteFolder(folder: MailFolder): Promise<void> {
    const wasOpen: boolean = this.chosen().folder?.folderId === folder.id;
    await this.changeFolders(
      async (): Promise<boolean> => this.bridge.mail.deleteFolder({ accountId: folder.accountId, folderId: folder.id }),
      `Deleted ${folder.name}`,
    );
    if (wasOpen && !this.folderList().some((candidate: MailFolder): boolean => candidate.id === folder.id)) {
      await this.selectUnified();
    }
  }

  /** Puts back what the last Undo offered would (Z). */
  public async undoLast(): Promise<void> {
    const moves: ReadonlyArray<UndoMove> = this.lastMoves;
    if (moves.length > 0) {
      this.lastMoves = [];
      await this.undoMoves(moves);
    }
  }

  /** Opens the next unread conversation below the open one, or the first. */
  public async openNextUnread(): Promise<void> {
    const rows: ReadonlyArray<MailConversation> = this.rows();
    const current: MailConversation | undefined = this.selectedConversation();
    const from: number = current === undefined ? -1 : rows.indexOf(current);
    const next: MailConversation | undefined = rows
      .slice(from + 1)
      .find((row: MailConversation): boolean => row.unreadCount > 0);
    if (next !== undefined) {
      await this.open(next.latest);
    }
  }

  /**
   * Marks the whole folder read, or empties Deleted Items or Junk for good (the page asks first).
   * @param action What to do.
   */
  public async applyToFolder(action: FolderAction): Promise<void> {
    const folder: MailFolderRef | undefined = this.chosen().folder;
    if (folder === undefined) {
      return;
    }
    try {
      const result: FolderActionResult = await this.bridge.mail.applyToFolder({ folder, action });
      if (result.failed > 0) {
        this.toasts.show(
          `${String(result.failed)} could not be changed. Check your connection, then try again.`,
          Intent.Warning,
        );
      } else {
        this.toasts.show(action === FolderAction.Empty ? 'Emptied' : 'Marked all as read', Intent.Neutral);
      }
    } catch {
      this.toasts.show('That did not work. Check your connection, then try again.', Intent.Danger);
    }
    this.openMessage.set(undefined);
    this.clearSelection();
    await this.reload();
  }

  /**
   * Prints the open message through the system's print dialog.
   * @param html The document to print.
   */
  public async print(html: string): Promise<void> {
    try {
      await this.bridge.mail.print({ html, title: this.openMessage()?.subject ?? '' });
    } catch {
      this.toasts.show('Orbit could not print that message.', Intent.Danger);
    }
  }

  /**
   * Keeps the open message as a PDF in Downloads.
   * @param html The document to print to it.
   */
  public async savePdf(html: string): Promise<void> {
    try {
      const saved: SavedAttachment = await this.bridge.mail.savePdf({
        html,
        title: this.openMessage()?.subject ?? '',
      });
      this.toasts.show(`Saved ${saved.fileName} to Downloads`, Intent.Success);
    } catch {
      this.toasts.show('Orbit could not save that message as a PDF.', Intent.Danger);
    }
  }

  /**
   * Leaves a message's list in one click, at the address the message itself gives.
   * @param message The message the user was asked about, which may no longer be the open one.
   */
  public async unsubscribeOneClick(message: MailMessage): Promise<void> {
    try {
      await this.bridge.mail.unsubscribe({ accountId: message.accountId, messageId: message.id });
      this.toasts.show('Unsubscribed. It can take a few days for the mail to stop.', Intent.Success);
    } catch {
      this.toasts.show('The list did not answer, so you may still be on it. Try again later.', Intent.Danger);
    }
  }

  /**
   * Takes back a message held for Undo.
   * @param heldId Its id.
   * @returns Returns `false` when it already went.
   */
  public async cancelHeld(heldId: number): Promise<boolean> {
    try {
      return await this.bridge.mail.cancelHeld({ heldId });
    } catch {
      return false;
    }
  }

  /**
   * Snoozes the open message until a time: it leaves the inbox and comes back unread then.
   * @param until When, ISO 8601.
   */
  public async snooze(until: string): Promise<void> {
    const message: MailMessage | undefined = this.openMessage();
    if (message === undefined) {
      return;
    }
    try {
      await this.bridge.mail.snooze({ accountId: message.accountId, messageId: message.id, until });
      this.toasts.show(
        `Snoozed until ${new Date(until).toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' })}`,
        Intent.Neutral,
      );
      this.openMessage.set(undefined);
      await this.reload();
    } catch {
      this.toasts.show('Orbit could not snooze that message.', Intent.Danger);
    }
  }

  /** Keeps a row at the top of the list, or lets it go back to its place; kept on this computer. */
  public togglePinned(message: MailMessageSummary): void {
    const key: string = `${message.accountId}/${message.id}`;
    const next: Set<string> = new Set<string>(this.pins());
    if (!next.delete(key)) {
      next.add(key);
    }
    this.pins.set(next);
    try {
      localStorage.setItem(pinnedKey, JSON.stringify([...next].slice(0, 500)));
    } catch {
      // Pinning still works for now when it can't be kept.
    }
  }

  public isPinned(message: MailMessageSummary): boolean {
    return this.pins().has(`${message.accountId}/${message.id}`);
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

  /** Saves an attachment to Downloads, following its progress. */
  public async saveAttachment(attachment: MailAttachment): Promise<void> {
    await this.transfer(attachment, async (request: AttachmentRequest): Promise<void> => {
      const saved: SavedAttachment = await this.bridge.mail.saveAttachment(request);
      this.toasts.show(`Saved ${saved.fileName} to Downloads`, Intent.Success);
    });
  }

  /** Saves an attachment where the user chooses. */
  public async saveAttachmentAs(attachment: MailAttachment): Promise<void> {
    await this.transfer(attachment, async (request: AttachmentRequest): Promise<void> => {
      const result: SaveAsResult = await this.bridge.mail.saveAttachmentAs(request);
      if (result.isSaved) {
        this.toasts.show(`Saved ${result.fileName}`, Intent.Success);
      }
    });
  }

  /** Saves every file attached to the open message to Downloads. */
  public async saveAllAttachments(): Promise<void> {
    const ref: MessageRef | undefined = this.openRef();
    if (ref === undefined) {
      return;
    }
    try {
      const saved: SavedAttachments = await this.bridge.mail.saveAllAttachments(ref);
      this.toasts.show(
        saved.fileNames.length === 1
          ? `Saved ${saved.fileNames[0] ?? ''} to Downloads`
          : `Saved ${String(saved.fileNames.length)} files to Downloads`,
        Intent.Success,
      );
    } catch {
      this.toasts.show('Orbit could not save the attachments. Check your connection, then try again.', Intent.Danger);
    }
  }

  /**
   * Opens an attachment in its default app. A risky one comes back unopened, with its risk, for the
   * page to ask about and ask again with `isConfirmed`.
   * @param attachment The attachment.
   * @param isConfirmed Whether the user confirmed a risk already named.
   * @returns Returns how it went, or `undefined` when it failed.
   */
  public async openAttachment(
    attachment: MailAttachment,
    isConfirmed: boolean,
  ): Promise<OpenAttachmentResult | undefined> {
    let result: OpenAttachmentResult | undefined;
    await this.transfer(attachment, async (request: AttachmentRequest): Promise<void> => {
      result = await this.bridge.mail.openAttachment({ attachment: request, isConfirmed });
    });
    return result;
  }

  /**
   * An attachment to preview, or `undefined` when it couldn't be fetched. A PDF opens in a window of
   * its own and answers that it did.
   */
  public async previewAttachment(attachment: MailAttachment): Promise<AttachmentPreview | undefined> {
    const ref: MessageRef | undefined = this.openRef();
    if (ref === undefined) {
      return undefined;
    }
    try {
      return await this.bridge.mail.previewAttachment({ ...ref, attachmentId: attachment.id });
    } catch {
      this.toasts.show(`Orbit could not fetch ${attachment.name}.`, Intent.Danger);
      return undefined;
    }
  }

  /** Fetches an attachment the user pressed on, ready to drag out. */
  public prepareDrag(attachment: MailAttachment): void {
    const ref: MessageRef | undefined = this.openRef();
    if (ref !== undefined) {
      void this.bridge.mail.prepareAttachmentDrag({ ...ref, attachmentId: attachment.id }).catch((): boolean => false);
    }
  }

  /** Drags an attachment out of the window, as a file. */
  public async dragAttachment(attachment: MailAttachment): Promise<void> {
    const ref: MessageRef | undefined = this.openRef();
    if (ref === undefined) {
      return;
    }
    try {
      await this.bridge.mail.dragAttachment({ ...ref, attachmentId: attachment.id });
    } catch {
      this.toasts.show(`Orbit could not fetch ${attachment.name} to drag it.`, Intent.Danger);
    }
  }

  /** Stops fetching an attachment. */
  public async cancelTransfer(attachment: MailAttachment): Promise<void> {
    const transferId: string | undefined = this.transferList().get(attachment.id)?.transferId;
    if (transferId !== undefined) {
      await this.bridge.mail.cancelAttachment({ transferId });
    }
  }

  // Runs a fetch of an attachment the user can follow (a percentage on its button) and cancel.
  private async transfer(
    attachment: MailAttachment,
    run: (request: AttachmentRequest) => Promise<void>,
  ): Promise<void> {
    const message: MailMessage | undefined = this.openMessage();
    if (message === undefined || this.transferList().has(attachment.id)) {
      return;
    }
    const transferId: string = crypto.randomUUID();
    this.setTransfer(attachment.id, { transferId, percent: 0 });
    try {
      await run({ accountId: message.accountId, messageId: message.id, attachmentId: attachment.id, transferId });
    } catch {
      this.toasts.show(`Orbit could not fetch ${attachment.name}, or it was cancelled.`, Intent.Danger);
    } finally {
      this.setTransfer(attachment.id, undefined);
    }
  }

  private setTransfer(id: MailAttachmentId, transfer: AttachmentTransfer | undefined): void {
    const next: Map<MailAttachmentId, AttachmentTransfer> = new Map<MailAttachmentId, AttachmentTransfer>(
      this.transferList(),
    );
    if (transfer === undefined) {
      next.delete(id);
    } else {
      next.set(id, transfer);
    }
    this.transferList.set(next);
  }

  private onProgress(progress: AttachmentProgress): void {
    for (const [id, transfer] of this.transferList()) {
      if (transfer.transferId === progress.transferId) {
        const percent: number =
          progress.total === 0 ? 0 : Math.min(99, Math.floor((progress.received / progress.total) * 100));
        this.setTransfer(id, { transferId: transfer.transferId, percent });
      }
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
    if (result.heldId !== undefined && result.scheduledFor === undefined) {
      // Held for Undo: the compose window says so, and takes it back if asked.
    } else if (result.scheduledFor !== undefined) {
      const when: string = new Date(result.scheduledFor).toLocaleString(undefined, {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        hour: 'numeric',
        minute: '2-digit',
      });
      this.toasts.show(
        result.isHeldByOrbit === true
          ? `Scheduled for ${when}. Orbit sends it, so leave it running then.`
          : `Scheduled for ${when}. It goes even if Orbit is closed.`,
        Intent.Success,
      );
    } else if (result.isQueued === true) {
      this.toasts.show(
        'Orbit is offline, so the message waits in the outbox. It goes when the connection is back.',
        Intent.Neutral,
      );
    } else if (result.isSent) {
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
      return { isReplyBelowQuote: false, undoSendSeconds: 0 };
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

  // Archives, deletes or moves one message as a batch of one, so it can be undone; a refusal throws.
  private async moveOne(
    message: MailMessageSummary,
    action: BulkAction,
    folderId?: MailFolderId,
  ): Promise<UndoMove | undefined> {
    const fromFolderId: MailFolderId | undefined = this.chosen().folder?.folderId;
    const result: BulkMailResult = await this.bridge.mail.applyToMany({
      accountId: message.accountId,
      messageIds: [message.id],
      action,
      ...(folderId === undefined ? {} : { folderId }),
      ...(fromFolderId === undefined ? {} : { fromFolderId }),
    });
    if (result.failed > 0) {
      throw new MailActionRefusedError();
    }
    return result.moved.length === 0
      ? undefined
      : { accountId: message.accountId, moved: result.moved, landedIn: folderId };
  }

  private async changeFolders(change: () => Promise<boolean>, done: string): Promise<void> {
    try {
      await change();
      this.toasts.show(done, Intent.Neutral);
    } catch {
      this.toasts.show('Orbit could not change that folder. Check your connection, then try again.', Intent.Danger);
    }
    await this.reload();
  }

  private async moveByRole(action: BulkAction, done: string): Promise<void> {
    const message: MailMessage | undefined = this.openMessage();
    if (this.selected().size > 0 || message === undefined) {
      await this.applyTo(action);
      return;
    }
    await this.leave(
      message,
      async (): Promise<UndoMove | undefined> => this.moveOne(message, action),
      done,
      'Orbit could not move that message, so it stays here. Check your connection, then try again.',
    );
  }

  // A toast with Undo; Z does the same while it is the latest.
  private offerUndo(done: string, moves: ReadonlyArray<UndoMove>): void {
    this.lastMoves = moves;
    this.toasts.show(done, Intent.Neutral, {
      label: 'Undo',
      run: (): void => {
        void this.undoLast();
      },
    });
  }

  // Puts moved messages back where they were, a batch per folder they came from.
  private async undoMoves(moves: ReadonlyArray<UndoMove>): Promise<void> {
    try {
      for (const move of moves) {
        const byFolder: Map<MailFolderId, Array<MailMessageId>> = new Map<MailFolderId, Array<MailMessageId>>();
        for (const moved of move.moved) {
          byFolder.set(moved.fromFolderId, [...(byFolder.get(moved.fromFolderId) ?? []), moved.id]);
        }
        for (const [folderId, ids] of byFolder) {
          for (const batch of chunksOf(ids, batchLimit)) {
            await this.bridge.mail.applyToMany({
              accountId: move.accountId,
              messageIds: batch,
              action: BulkAction.Move,
              folderId,
              ...(move.landedIn === undefined ? {} : { fromFolderId: move.landedIn }),
            });
          }
        }
      }
      this.toasts.show('Undone', Intent.Neutral);
    } catch {
      this.toasts.show('Orbit could not undo that. Check your connection, then try again.', Intent.Danger);
    }
    await this.reload();
  }

  // The rest of the conversation, from every folder; the list's own rows until it comes.
  private async loadThread(message: MailMessage): Promise<void> {
    const listed: ReadonlyArray<MailMessageSummary> = this.selectedConversation()?.messages ?? [];
    if (this.threadList().every((other: MailMessageSummary): boolean => other.threadId !== message.threadId)) {
      this.threadList.set([...listed].reverse());
    }
    try {
      const thread: ReadonlyArray<MailMessageSummary> = await this.bridge.mail.getConversation({
        accountId: message.accountId,
        messageId: message.id,
      });
      if (this.openMessage()?.id === message.id) {
        this.threadList.set(thread);
      }
    } catch {
      // The rows listed here stand in for the conversation.
    }
  }

  // A message that shows its own pictures in place names them `cid:`; they come from its service.
  private async loadOwnPictures(message: MailMessage): Promise<void> {
    if (message.body.kind !== MailBodyKind.Html || !/\bcid:/i.test(message.body.content)) {
      return;
    }
    try {
      const pictures: ReadonlyArray<InlineImage> = await this.bridge.mail.getInlineImages({
        accountId: message.accountId,
        messageId: message.id,
      });
      if (this.openMessage()?.id === message.id) {
        this.ownPictures.set(
          new Map<string, string>(
            pictures.map((picture: InlineImage): readonly [string, string] => [
              picture.contentId.toLowerCase(),
              picture.dataUrl,
            ]),
          ),
        );
      }
    } catch {
      // The pictures stay as grey boxes; the message itself still shows.
    }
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
  private async leave(message: MailMessage, change: MoveChange, done: string, failed: string): Promise<void> {
    const rows: ReadonlyArray<MailConversation> = this.rows();
    const current: MailConversation | undefined = this.selectedConversation();
    const after: MailConversation | undefined = current === undefined ? undefined : rows[rows.indexOf(current) + 1];
    let undo: UndoMove | undefined;
    try {
      undo = await change();
    } catch {
      this.toasts.show(failed, Intent.Danger);
      return;
    }
    if (undo === undefined) {
      this.toasts.show(done, Intent.Neutral);
    } else {
      this.offerUndo(done, [undo]);
    }
    this.messageList.set(
      this.messageList().filter((summary: MailMessageSummary): boolean => summary.id !== message.id),
    );
    const open: MailMessage | undefined = this.openMessage();
    if (open === undefined || !isSameMessage(open, message)) {
      // The user opened another message meanwhile, and stays on it.
      return;
    }
    this.openMessage.set(undefined);
    // Nor does the next one replace a message the user clicked and is waiting for.
    if (after !== undefined && this.requested() === undefined) {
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
