import { randomUUID } from 'node:crypto';
import type { SendReceipt } from './outbox/send-receipt';
import type { ScheduledRecord } from './outbox/scheduled-record';
import type { SnoozeRecord } from './outbox/snooze-record';
import type { MailSnoozeStore } from './outbox/mail-snooze-store';
import type { ScheduledMail } from '@shared/mail/scheduled-mail';
import type { CancelScheduledRequest } from '@shared/mail/cancel-scheduled-request';
import type { SnoozeRequest } from '@shared/mail/snooze-request';
import type { SnoozedMail } from '@shared/mail/snoozed-mail';
import { formatAddressList } from '@shared/mail/format-address-list';
import type { MailStorage } from '@shared/mail/mail-storage';
import { defaultDownloadLimitMegabytes } from '@shared/mail/default-download-limit-megabytes';
import type { MailStorageSettingsStore } from './outbox/mail-storage-settings-store';
import { NetworkError } from '../net/network-error';
import type { MailOutbox } from './outbox/mail-outbox';
import type { MessageBefore } from './outbox/message-before';
import type { OutboxEntry } from './outbox/outbox-entry';
import { OutboxKind } from './outbox/outbox-kind';
import type { QueuedBulk } from './outbox/queued-bulk';
import type { QueuedFile } from './outbox/queued-file';
import type { QueuedSend } from './outbox/queued-send';
import { SendOutcome } from './outbox/send-outcome';
import { writeFile, open, type FileHandle } from 'node:fs/promises';
import { join } from 'node:path';
import type { AttachmentViewer } from '../files/attachment-viewer';
import type { FileQuarantine } from '../security/file-quarantine';
import type { AttachmentPreview } from '@shared/mail/attachment-preview';
import { AttachmentPreviewKind } from '@shared/mail/attachment-preview-kind';
import { sniffImageType } from '@shared/files/sniff-image-type';
import { previewLimits } from './attachments/preview-limits';
import { readableText } from './attachments/readable-text';
import { startsWithPdf } from '@shared/files/starts-with-pdf';
import type { AttachmentWriter } from './providers/attachment-writer';
import type { TransferProgress } from './attachments/transfer-progress';
import type { FileOpener } from '../files/file-opener';
import { riskOfAttachment } from '../files/risk-of-attachment';
import { AttachmentRisk } from '../files/attachment-risk';
import type { SavedForOpening } from './attachments/saved-for-opening';
import type { SavedAttachments } from '@shared/mail/saved-attachments';
import type { OpenAttachmentRequest } from '@shared/mail/open-attachment-request';
import type { OpenAttachmentResult } from '@shared/mail/open-attachment-result';
import { AttachmentOpenRisk } from '@shared/mail/attachment-open-risk';
import { AccountProvider } from '@shared/accounts/account-provider';
import type { OneClickUnsubscriber } from './unsubscribe/one-click-unsubscriber';
import type { Account } from '@shared/accounts/account';
import { AccountCapability } from '@shared/accounts/account-capability';
import type { AccountId } from '@shared/accounts/account-id';
import { ComposeMode } from '@shared/mail/compose-mode';
import type { AttachmentRequest } from '@shared/mail/attachment-request';
import type { FlagMessageRequest } from '@shared/mail/flag-message-request';
import type { ListMessagesRequest } from '@shared/mail/list-messages-request';
import type { LoadOlderRequest } from '@shared/mail/load-older-request';
import type { LoadOlderResult } from '@shared/mail/load-older-result';
import type { MailAttachment } from '@shared/mail/mail-attachment';
import type { MailAttachmentId } from '@shared/mail/mail-attachment-id';
import type { MailFolder } from '@shared/mail/mail-folder';
import type { MailFolderId } from '@shared/mail/mail-folder-id';
import type { MailFolderRef } from '@shared/mail/mail-folder-ref';
import { MailFolderRole } from '@shared/mail/mail-folder-role';
import type { MailMessage } from '@shared/mail/mail-message';
import type { MailMessageId } from '@shared/mail/mail-message-id';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import type { MarkReadRequest } from '@shared/mail/mark-read-request';
import type { MessageRef } from '@shared/mail/message-ref';
import type { MoveMessageRequest } from '@shared/mail/move-message-request';
import type { OutgoingMail } from '@shared/mail/outgoing-mail';
import type { SavedAttachment } from '@shared/mail/saved-attachment';
import type { SearchMailRequest } from '@shared/mail/search-mail-request';
import type { ServerSearchResult } from '@shared/mail/server-search-result';
import type { SetLabelRequest } from '@shared/mail/set-label-request';
import { BulkAction } from '@shared/mail/bulk-action';
import type { BulkMailRequest } from '@shared/mail/bulk-mail-request';
import type { BulkMailResult } from '@shared/mail/bulk-mail-result';
import type { MovedMessage } from '@shared/mail/moved-message';
import { FolderAction } from '@shared/mail/folder-action';
import type { CreateFolderRequest } from '@shared/mail/create-folder-request';
import type { MoveFolderRequest } from '@shared/mail/move-folder-request';
import type { RenameFolderRequest } from '@shared/mail/rename-folder-request';
import type { FolderActionRequest } from '@shared/mail/folder-action-request';
import type { FolderActionResult } from '@shared/mail/folder-action-result';
import type { DraftRef } from '@shared/mail/draft-ref';
import type { DraftSaveRequest } from '@shared/mail/draft-save-request';
import type { DraftSaveResult } from '@shared/mail/draft-save-result';
import type { LocalDraftId } from '@shared/mail/local-draft-id';
import type { UnsentDraft } from '@shared/mail/unsent-draft';
import type { SuggestAddressesRequest } from '@shared/mail/suggest-addresses-request';
import type { MailAddress } from '@shared/mail/mail-address';
import type { StageAttachmentRequest } from '@shared/mail/stage-attachment-request';
import type { StagedAttachment } from '@shared/mail/staged-attachment';
import type { StagedAttachmentId } from '@shared/mail/staged-attachment-id';
import { attachmentLimitFor } from '@shared/mail/attachment-limit-for';
import { inlineImageContentId } from '@shared/mail/inline-image-content-id';

import type { AccountDirectory } from '../accounts/account-directory';
import type { AppLogger } from '../logging/app-logger';
import type { AttachmentSaver } from './attachments/attachment-saver';
import { isInvitationAttachment } from './attachments/is-invitation-attachment';
import type { MailCacheStore } from './cache/mail-cache-store';
import type { BatchOutcome } from './providers/batch-outcome';
import type { SucceededOutcome } from './providers/succeeded-outcome';
import { succeeded } from './providers/succeeded';
import type { OlderState } from './cache/older-state';
import type { OlderPage } from './providers/older-page';
import { toInlineImages } from './attachments/to-inline-images';
import type { InlineImage } from '@shared/mail/inline-image';
import type { SearchHits } from './providers/search-hits';
import { createLocalDraftId } from './compose/create-local-draft-id';
import type { LocalDraftStore } from './compose/local-draft-store';
import type { MailContactStore } from './contacts/mail-contact-store';
import type { AttachmentStaging } from './compose/attachment-staging';
import { safeContentType } from './compose/safe-content-type';
import { safeFileName } from './attachments/safe-file-name';
import type { OutgoingAttachment } from './compose/outgoing-attachment';
import type { MailMessageDetail } from './cache/mail-message-detail';
import type { CalendarMessage } from './cross-part/calendar-message';
import { MailAttachmentsTooLargeError } from './errors/mail-attachments-too-large-error';
import { MailNotFoundError } from './errors/mail-not-found-error';
import { MailUnsupportedError } from './errors/mail-unsupported-error';
import type { MessageDetailLoader } from './message-detail-loader';
import type { AttachmentContent } from './providers/attachment-content';
import { MailFolderModel } from './providers/mail-folder-model';
import type { MailProvider } from './providers/mail-provider';
import { MailReport } from './providers/mail-report';
import type { MailProviderRegistry } from './providers/mail-provider-registry';
import type { MailSynchronizer } from './sync/mail-synchronizer';

/** A snooze that comes back this much after its time is said to be late. */
const lateSnoozeMilliseconds: number = 5 * 60 * 1000;
/** Messages this recent have their text fetched ahead. */
const fetchAheadDays: number = 14;
/** At most this many are fetched ahead each sync. */
const fetchAheadPerSync: number = 25;
/** The most of a message's source View Source shows. */
const maximumSource: number = 2 * 1024 * 1024;
/** The most messages of one conversation the reading pane shows. */
const maximumConversation: number = 200;
/** Folders are followed this far up when checking where one sits. */
const maximumFolderDepth: number = 64;
/** Messages of a folder-wide action sent to the service at once. */
const folderActionBatch: number = 1000;
/** The most messages kept for one account; beyond it, the oldest are let go. */
const maximumKeptMessages: number = 20_000;

/** What a move in or out of Junk tells the account's service. */
const reports: ReadonlyMap<BulkAction, MailReport> = new Map<BulkAction, MailReport>([
  [BulkAction.Junk, MailReport.Junk],
  [BulkAction.NotJunk, MailReport.NotJunk],
  [BulkAction.ReportPhishing, MailReport.Phishing],
]);

/**
 * Everything windows and agents can do with mail. Reads come from the local cache (fast and
 * offline); changes go to the provider first, then the cache, then every window hears of it.
 */
export class MailService {
  public constructor(
    private readonly accounts: AccountDirectory,
    private readonly cache: MailCacheStore,
    private readonly providers: MailProviderRegistry,
    private readonly details: MessageDetailLoader,
    private readonly synchronizer: MailSynchronizer,
    private readonly saver: AttachmentSaver,
    private readonly syncNow: () => Promise<void>,
    private readonly syncSoon: () => void,
    private readonly onChanged: (accountId: AccountId | undefined) => Promise<void>,
    private readonly now: () => number,
    private readonly staging: AttachmentStaging,
    private readonly contacts: MailContactStore,
    private readonly localDrafts: LocalDraftStore,
    private readonly logger: AppLogger,
    private readonly oneClick?: OneClickUnsubscriber,
    private readonly fileOpener?: FileOpener,
    private readonly viewer?: AttachmentViewer,
    private readonly quarantine?: FileQuarantine,
    private readonly offline?: MailOutbox,
    private readonly storageSettings?: MailStorageSettingsStore,
  ) {}

  /** Attachments fetched to be dragged out, by attachment. */
  private readonly dragFiles: Map<string, Promise<string>> = new Map<string, Promise<string>>();

  /** Attachments saved to be opened, so confirming a risky one opens the same file. */
  private readonly savedForOpening: Map<string, SavedForOpening> = new Map<string, SavedForOpening>();

  public async listFolders(): Promise<ReadonlyArray<MailFolder>> {
    let folders: ReadonlyArray<MailFolder> = await this.cache.listFolders();
    if (folders.length === 0 && (await this.accounts.list(AccountCapability.Mail)).length > 0) {
      await this.syncNow();
      folders = await this.cache.listFolders();
    }
    const accounts: ReadonlyArray<AccountId> = (await this.accounts.list(AccountCapability.Mail)).map(
      (account: Account): AccountId => account.id,
    );
    return [...folders].sort(
      (a: MailFolder, b: MailFolder): number => accounts.indexOf(a.accountId) - accounts.indexOf(b.accountId),
    );
  }

  public async listMessages(request: ListMessagesRequest): Promise<ReadonlyArray<MailMessageSummary>> {
    if (request.folder === undefined) {
      if ((await this.cache.listFolders()).length === 0) {
        await this.syncNow();
      }
      return this.cache.listMessages(undefined, request.limit);
    }
    if (!(await this.cache.wasSynced(request.folder))) {
      const folder: MailFolder = await this.folderOf(request.folder);
      await this.synchronizer.syncFolder(await this.account(request.folder.accountId), folder);
    }
    return this.cache.listMessages(request.folder, request.limit);
  }

  /**
   * The newest messages in each account's folder with a role.
   * @param role The role, such as the inbox.
   * @param accountId One account; `undefined` for all.
   * @param limit How many.
   * @returns Returns them, newest first.
   */
  public async listByRole(
    role: MailFolderRole,
    accountId: AccountId | undefined,
    limit: number,
  ): Promise<ReadonlyArray<MailMessageSummary>> {
    if (role === MailFolderRole.Inbox && accountId === undefined) {
      return this.listMessages({ limit });
    }
    const accounts: ReadonlyArray<Account> =
      accountId === undefined ? await this.accounts.list(AccountCapability.Mail) : [await this.account(accountId)];
    const messages: Array<MailMessageSummary> = [];
    for (const account of accounts) {
      const folder: MailFolder | undefined = await this.cache.folderByRole(account.id, role);
      if (folder !== undefined) {
        messages.push(...(await this.listMessages({ folder: { accountId: account.id, folderId: folder.id }, limit })));
      }
    }
    return messages
      .sort((a: MailMessageSummary, b: MailMessageSummary): number => b.receivedAt.localeCompare(a.receivedAt))
      .slice(0, limit);
  }

  /**
   * Fetches a page of older mail into the copy kept here: a folder's, or every inbox's for the
   * unified inbox. The copy is kept within a size, its oldest mail let go first.
   * @param request The folder, or none for every inbox.
   * @returns Returns whether the oldest mail has been reached.
   */
  public async loadOlder(request: LoadOlderRequest): Promise<LoadOlderResult> {
    const folders: ReadonlyArray<MailFolderRef> =
      request.folder !== undefined
        ? [request.folder]
        : (await this.cache.listFolders())
            .filter((folder: MailFolder): boolean => folder.role === MailFolderRole.Inbox)
            .map((folder: MailFolder): MailFolderRef => ({ accountId: folder.accountId, folderId: folder.id }));
    let isAtEnd: boolean = true;
    for (const ref of folders) {
      const state: OlderState = await this.cache.olderState(ref);
      if (state.isDone) {
        continue;
      }
      const account: Account = await this.account(ref.accountId);
      const folder: MailFolder = await this.folderOf(ref);
      const page: OlderPage = await this.provider(account).fetchOlder(folder, state.cursor, state.oldest);
      await this.cache.applyOlder(ref, page);
      await this.cache.trim(ref.accountId, maximumKeptMessages);
      isAtEnd = isAtEnd && page.cursor === undefined;
      await this.onChanged(ref.accountId);
    }
    return { isAtEnd };
  }

  public async search(request: SearchMailRequest): Promise<ReadonlyArray<MailMessageSummary>> {
    return this.cache.search(request.query, request.folder?.accountId ?? request.accountId, request.limit, {
      folder: request.folder,
      filters: request.filters,
    });
  }

  /**
   * Searches the accounts themselves, with each service's own search, for mail older than what is
   * kept here; what they find is kept, so it can be opened. An account that can't be reached
   * leaves the result partial rather than failing it.
   * @param request The search, and where.
   * @returns Returns what was found, newest first, and whether an account was missed.
   */
  public async searchServer(request: SearchMailRequest): Promise<ServerSearchResult> {
    const accountId: AccountId | undefined = request.folder?.accountId ?? request.accountId;
    const accounts: ReadonlyArray<Account> =
      accountId === undefined ? await this.accounts.list(AccountCapability.Mail) : [await this.account(accountId)];
    const folder: MailFolder | undefined =
      request.folder === undefined ? undefined : await this.folderOf(request.folder);
    const found: Array<MailMessageSummary> = [];
    let isPartial: boolean = false;
    for (const account of accounts) {
      try {
        const hits: SearchHits = await this.provider(account).searchServer(
          request.query,
          request.filters,
          folder,
          request.limit,
        );
        await this.cache.saveFound(account.id, hits);
        found.push(...hits.messages);
      } catch (error: unknown) {
        this.logger.warn('mail', `Searching ${account.id} failed.`, error);
        isPartial = true;
      }
    }
    return {
      messages: found
        .sort((a: MailMessageSummary, b: MailMessageSummary): number => b.receivedAt.localeCompare(a.receivedAt))
        .slice(0, request.limit),
      isPartial,
    };
  }

  public async getMessage(ref: MessageRef): Promise<MailMessage> {
    const summary: MailMessageSummary = await this.summary(ref);
    const detail: MailMessageDetail = await this.details.load(await this.account(ref.accountId), summary);
    const latest: MailMessageSummary = (await this.cache.getSummary(ref.accountId, ref.messageId)) ?? summary;
    const labelled: boolean = this.provider(await this.account(ref.accountId)).folderModel === MailFolderModel.Labels;
    return {
      ...latest,
      cc: detail.cc,
      replyTo: detail.replyTo,
      body: detail.body,
      attachments: detail.attachments,
      meetingLinks: detail.meetingLinks,
      invitationUid: detail.invitationUid,
      remoteImagesAllowed: await this.cache.isSenderTrusted(latest.from.address),
      ...(labelled ? { labelIds: await this.cache.foldersOf(ref.accountId, ref.messageId) } : {}),
      ...(detail.unsubscribe === undefined ? {} : { unsubscribe: detail.unsubscribe }),
    };
  }

  public async markRead(request: MarkReadRequest): Promise<boolean> {
    const summary: MailMessageSummary = await this.summary(request);
    if (summary.isRead !== request.isRead) {
      await this.waitingIfOffline(
        request,
        request.isRead ? BulkAction.MarkRead : BulkAction.MarkUnread,
        async (provider: MailProvider): Promise<void> => {
          await provider.setRead(summary, request.isRead);
          await this.cache.setRead(summary, request.isRead);
          await this.onChanged(request.accountId);
        },
      );
    }
    return true;
  }

  public async flag(request: FlagMessageRequest): Promise<boolean> {
    const summary: MailMessageSummary = await this.summary(request);
    if (summary.isFlagged !== request.isFlagged) {
      await this.waitingIfOffline(
        request,
        request.isFlagged ? BulkAction.Flag : BulkAction.Unflag,
        async (provider: MailProvider): Promise<void> => {
          await provider.setFlagged(summary, request.isFlagged);
          await this.cache.setFlagged(summary, request.isFlagged);
          await this.onChanged(request.accountId);
        },
      );
    }
    return true;
  }

  // Makes a change to one message now, or, with no connection, keeps it in the outbox.
  private async waitingIfOffline(
    ref: MessageRef,
    action: BulkAction,
    change: (provider: MailProvider) => Promise<void>,
  ): Promise<void> {
    const account: Account = await this.account(ref.accountId);
    const provider: MailProvider = this.provider(account);
    const message: MailMessageSummary = await this.summary(ref);
    if (await this.mustWait()) {
      await this.queueBulk(account, provider, [message], { accountId: account.id, messageIds: [message.id], action });
      return;
    }
    try {
      await change(provider);
    } catch (error: unknown) {
      if (!(error instanceof NetworkError) || this.offline === undefined) {
        throw error;
      }
      this.offline.connection.markOffline();
      await this.queueBulk(account, provider, [message], { accountId: account.id, messageIds: [message.id], action });
    }
  }

  /**
   * Moves a message to another folder of its account. Where a message can be in several (Gmail's
   * labels), it leaves only the folder it was moved from.
   * @param request The message, the folder, and the folder it is moved from.
   * @returns Returns the message's id afterwards.
   */
  public async move(request: MoveMessageRequest): Promise<MailMessageId> {
    const summary: MailMessageSummary = await this.summary(request);
    const destination: MailFolder = await this.folderOf({ accountId: request.accountId, folderId: request.folderId });
    const provider: MailProvider = this.provider(await this.account(request.accountId));
    if (provider.folderModel === MailFolderModel.OneFolder) {
      if (summary.folderId === destination.id) {
        return summary.id;
      }
      const newId: MailMessageId = await provider.move(summary, destination.id);
      await this.cache.move(summary, newId, { leavesAll: true, leaves: [], joins: [destination.id] });
      await this.onChanged(request.accountId);
      return newId;
    }
    const source: MailFolderId = request.fromFolderId ?? summary.folderId;
    if (source === destination.id) {
      return summary.id;
    }
    const sourceFolder: MailFolder | undefined = await this.cache.folder({
      accountId: request.accountId,
      folderId: source,
    });
    const newId: MailMessageId = await provider.move(summary, destination.id, source);
    // All Mail is not a label: a message stays in it wherever else it goes, until it is binned.
    const leaves: ReadonlyArray<MailFolderId> = sourceFolder?.role === MailFolderRole.All ? [] : [source];
    await this.cache.move(summary, newId, {
      leavesAll: destination.role === MailFolderRole.Trash,
      leaves,
      joins: [destination.id],
    });
    await this.onChanged(request.accountId);
    return newId;
  }

  public async archive(ref: MessageRef): Promise<MailMessageId> {
    const summary: MailMessageSummary = await this.summary(ref);
    const provider: MailProvider = this.provider(await this.account(ref.accountId));
    if (provider.folderModel === MailFolderModel.Labels) {
      return this.archiveLabelled(summary, provider);
    }
    const archive: MailFolder | undefined = await this.cache.folderByRole(ref.accountId, MailFolderRole.Archive);
    if (archive?.id === summary.folderId) {
      return summary.id;
    }
    const newId: MailMessageId = await provider.archive(summary);
    await this.cache.move(summary, newId, {
      leavesAll: true,
      leaves: [],
      joins: archive === undefined ? [] : [archive.id],
    });
    await this.onChanged(ref.accountId);
    return newId;
  }

  /**
   * Does one thing to many messages of an account, sent to its service in batches (Gmail's
   * batchModify, Graph's JSON `$batch`) rather than one request each.
   * @param request The messages and what to do.
   * @returns Returns what was moved, for undoing it, and how many the service refused.
   */
  public async applyToMany(request: BulkMailRequest): Promise<BulkMailResult> {
    const account: Account = await this.account(request.accountId);
    const provider: MailProvider = this.provider(account);
    const found: ReadonlyArray<MailMessageSummary | undefined> = await Promise.all(
      request.messageIds.map(async (id: MailMessageId): Promise<MailMessageSummary | undefined> =>
        this.cache.getSummary(account.id, id),
      ),
    );
    const messages: ReadonlyArray<MailMessageSummary> = found.filter(
      (message: MailMessageSummary | undefined): message is MailMessageSummary => message !== undefined,
    );
    if (await this.mustWait()) {
      return this.queueBulk(account, provider, messages, request);
    }
    let outcome: BulkMailResult;
    try {
      outcome = await this.applyAction(account, provider, messages, request);
    } catch (error: unknown) {
      if (!(error instanceof NetworkError) || this.offline === undefined) {
        throw error;
      }
      this.offline.connection.markOffline();
      return this.queueBulk(account, provider, messages, request);
    }
    await this.onChanged(account.id);
    return { moved: outcome.moved, failed: outcome.failed + request.messageIds.length - messages.length };
  }

  /**
   * Makes a folder, at the top level or inside one of the user's own (or, where folders hold
   * messages one at a time, inside the inbox).
   * @param request The account, the name and where it goes.
   * @returns Returns `true`.
   */
  public async createFolder(request: CreateFolderRequest): Promise<boolean> {
    const account: Account = await this.account(request.accountId);
    const provider: MailProvider = this.provider(account);
    const parent: MailFolder | undefined =
      request.parentId === undefined
        ? undefined
        : await this.parentFolder(provider, { accountId: account.id, folderId: request.parentId });
    await provider.createFolder(request.name, parent);
    await this.refreshFolders(account, provider);
    return true;
  }

  /**
   * Renames one of the user's own folders; the inbox and the other folders with a role keep theirs.
   * @param request The folder and its new name.
   * @returns Returns `true`.
   */
  public async renameFolder(request: RenameFolderRequest): Promise<boolean> {
    const folder: MailFolder = await this.ownFolder(request.folder);
    const account: Account = await this.account(folder.accountId);
    const provider: MailProvider = this.provider(account);
    await provider.renameFolder(folder, request.name);
    await this.refreshFolders(account, provider);
    return true;
  }

  /**
   * Moves one of the user's own folders inside another of the same account, or to the top level.
   * A folder can't go inside itself or one of its own folders.
   * @param request The folder and where it goes.
   * @returns Returns `true`.
   */
  public async moveFolder(request: MoveFolderRequest): Promise<boolean> {
    const folder: MailFolder = await this.ownFolder(request.folder);
    const account: Account = await this.account(folder.accountId);
    const provider: MailProvider = this.provider(account);
    const parent: MailFolder | undefined =
      request.parentId === undefined
        ? undefined
        : await this.parentFolder(provider, { accountId: account.id, folderId: request.parentId });
    if (parent !== undefined && (await this.isWithin(parent, folder))) {
      throw new MailUnsupportedError('A folder can’t go inside itself.');
    }
    await provider.moveFolder(folder, parent);
    await this.refreshFolders(account, provider);
    return true;
  }

  /**
   * Deletes one of the user's own folders, with the folders inside it. The inbox and the other
   * folders with a role can't be deleted, whatever the window asks.
   * @param ref The folder.
   * @returns Returns `true`.
   */
  public async deleteFolder(ref: MailFolderRef): Promise<boolean> {
    const folder: MailFolder = await this.ownFolder(ref);
    const account: Account = await this.account(folder.accountId);
    const provider: MailProvider = this.provider(account);
    await provider.deleteFolder(folder);
    await this.refreshFolders(account, provider);
    return true;
  }

  /**
   * Does one thing to every message kept of a folder, a thousand at a time: marks them all read, or
   * empties Deleted Items or Junk for good. No other folder can be emptied, whatever the window asks.
   * @param request The folder and what to do.
   * @returns Returns how many were done and how many failed.
   */
  public async applyToFolder(request: FolderActionRequest): Promise<FolderActionResult> {
    const folder: MailFolder = await this.folderOf(request.folder);
    const isEmptying: boolean = request.action === FolderAction.Empty;
    if (isEmptying && folder.role !== MailFolderRole.Trash && folder.role !== MailFolderRole.Junk) {
      throw new MailUnsupportedError('Only Deleted Items and Junk can be emptied.');
    }
    const account: Account = await this.account(folder.accountId);
    const provider: MailProvider = this.provider(account);
    const listed: ReadonlyArray<MailMessageSummary> = await this.cache.listMessages(
      request.folder,
      maximumKeptMessages,
    );
    const messages: ReadonlyArray<MailMessageSummary> = isEmptying
      ? listed
      : listed.filter((message: MailMessageSummary): boolean => !message.isRead);
    let done: number = 0;
    let failed: number = 0;
    for (let start: number = 0; start < messages.length; start += folderActionBatch) {
      const batch: ReadonlyArray<MailMessageSummary> = messages.slice(start, start + folderActionBatch);
      if (isEmptying) {
        for (const message of batch) {
          try {
            await provider.deletePermanently(message);
            await this.cache.delete(message);
            done++;
          } catch {
            failed++;
          }
        }
      } else {
        const result: BulkMailResult = await this.applyAction(account, provider, batch, {
          accountId: account.id,
          messageIds: batch.map((message: MailMessageSummary): MailMessageId => message.id),
          action: BulkAction.MarkRead,
        });
        done += batch.length - result.failed;
        failed += result.failed;
      }
    }
    await this.onChanged(account.id);
    return { done, failed };
  }

  /**
   * Puts a label on a message or takes it off, where messages carry labels (Gmail).
   * @param request The message, the label, and whether it should carry it.
   * @returns Returns `true`.
   */
  public async setLabel(request: SetLabelRequest): Promise<boolean> {
    const summary: MailMessageSummary = await this.summary(request);
    const label: MailFolder = await this.folderOf({ accountId: request.accountId, folderId: request.folderId });
    const provider: MailProvider = this.provider(await this.account(request.accountId));
    if (provider.folderModel !== MailFolderModel.Labels) {
      throw new MailUnsupportedError('This account files each message in one folder; move it instead.');
    }
    if (label.role !== MailFolderRole.Other && label.role !== MailFolderRole.Inbox) {
      throw new MailUnsupportedError('Only the inbox and your own labels can be put on or taken off.');
    }
    await provider.setLabel(summary, label.id, request.isApplied);
    await this.cache.move(
      summary,
      summary.id,
      request.isApplied
        ? { leavesAll: false, leaves: [], joins: [label.id] }
        : { leavesAll: false, leaves: [label.id], joins: [] },
    );
    await this.onChanged(request.accountId);
    return true;
  }

  /**
   * Deletes a message: to the Deleted folder, or for good when it is already there.
   * @param ref The message.
   * @returns Returns `true`.
   */
  public async delete(ref: MessageRef): Promise<boolean> {
    const summary: MailMessageSummary = await this.summary(ref);
    const provider: MailProvider = this.provider(await this.account(ref.accountId));
    const trash: MailFolder | undefined = await this.cache.folderByRole(ref.accountId, MailFolderRole.Trash);
    const folders: ReadonlyArray<MailFolderId> = await this.cache.foldersOf(ref.accountId, ref.messageId);
    if (trash === undefined || folders.includes(trash.id)) {
      await provider.deletePermanently(summary);
      await this.cache.delete(summary);
    } else {
      const newId: MailMessageId = await provider.move(summary, trash.id);
      await this.cache.move(summary, newId, { leavesAll: true, leaves: [], joins: [trash.id] });
    }
    await this.onChanged(ref.accountId);
    return true;
  }

  /**
   * Sends a message. Only reached when the user pressed Send, or approved an agent's request.
   * @param mail What was written.
   * @returns Returns `true`.
   */
  /**
   * Sends a message. Held first for Undo when the user wants that; with no connection, kept (with
   * its files) in the outbox to go when the connection comes back. One set to send later is handed
   * to its service to hold where the service can, and otherwise held by Orbit until then.
   * @param mail What the user wrote.
   * @param holdSeconds How long to hold it for Undo; 0 for not at all.
   * @returns Returns what became of it.
   */
  public async send(mail: OutgoingMail, holdSeconds: number = 0): Promise<SendReceipt> {
    const account: Account = await this.account(mail.accountId);
    const provider: MailProvider = this.provider(account);
    const attachments: ReadonlyArray<OutgoingAttachment> = await this.attachmentsOf(mail, account);
    const now: number = this.now();
    const sendAt: number | undefined = mail.sendAt === undefined ? undefined : Date.parse(mail.sendAt);
    const isLater: boolean = sendAt !== undefined && sendAt > now + 60_000;
    const offline: MailOutbox | undefined = this.offline;
    if (offline !== undefined && ((isLater && !provider.canScheduleSend) || (!isLater && holdSeconds > 0))) {
      const until: number = isLater && sendAt !== undefined ? sendAt : now + holdSeconds * 1000;
      const heldId: number = await offline.store.addSend(account.id, this.queuedSendOf(mail, attachments), until);
      offline.wakeIn?.(until - now + 250);
      return isLater
        ? { outcome: SendOutcome.Scheduled, heldId, until, isHeldByOrbit: true }
        : { outcome: SendOutcome.Held, heldId, until };
    }
    try {
      if (isLater && sendAt !== undefined) {
        await this.handOverScheduled(account, provider, mail, attachments, sendAt);
      } else {
        await provider.send(mail, await this.original(mail), attachments);
      }
    } catch (error: unknown) {
      if (!(error instanceof NetworkError) || offline === undefined) {
        throw error;
      }
      offline.connection.markOffline();
      await offline.store.addSend(account.id, this.queuedSendOf(mail, attachments));
      this.staging.release([...(mail.attachments ?? []), ...(mail.inlineImages ?? [])]);
      await this.onChanged(account.id);
      return { outcome: SendOutcome.Queued };
    }
    offline?.connection.markOnline();
    this.staging.release([...(mail.attachments ?? []), ...(mail.inlineImages ?? [])]);
    await this.contacts.noteWritten([...mail.to, ...mail.cc, ...mail.bcc]);
    await this.forgetDraftOf(mail, account);
    this.syncSoon();
    return isLater && sendAt !== undefined
      ? { outcome: SendOutcome.Scheduled, until: sendAt, isHeldByOrbit: false }
      : { outcome: SendOutcome.Sent };
  }

  /**
   * Takes back a message held for Undo, while it still waits. Its files stay staged, so the window
   * that wrote it can carry on with it.
   * @param heldId Its id in the outbox.
   * @returns Returns `false` when it already went.
   */
  public async cancelHeld(heldId: number): Promise<boolean> {
    return (await this.offline?.store.takeHeld(heldId, this.now())) !== undefined;
  }

  /** Messages set to send later, held by Orbit or by their service, soonest first. */
  public async listScheduled(): Promise<ReadonlyArray<ScheduledMail>> {
    if (this.offline === undefined) {
      return [];
    }
    const now: number = this.now();
    const local: ReadonlyArray<ScheduledMail> = (await this.offline.store.list()).flatMap(
      (entry: OutboxEntry): ReadonlyArray<ScheduledMail> =>
        entry.kind === OutboxKind.Send && entry.payload.mail.sendAt !== undefined && (entry.notBefore ?? 0) > now
          ? [
              {
                id: `local:${String(entry.id)}`,
                accountId: entry.accountId,
                subject: entry.payload.mail.subject,
                to: formatAddressList(entry.payload.mail.to),
                sendAt: new Date(entry.notBefore ?? now).toISOString(),
                isHeldByOrbit: true,
              },
            ]
          : [],
    );
    const remote: ReadonlyArray<ScheduledMail> = ((await this.offline.scheduled?.list(now)) ?? []).map(
      (record: ScheduledRecord): ScheduledMail => ({
        id: `remote:${record.scheduleId}`,
        accountId: record.accountId,
        subject: record.mail.subject,
        to: formatAddressList(record.mail.to),
        sendAt: new Date(record.sendAt).toISOString(),
        isHeldByOrbit: false,
      }),
    );
    return [...local, ...remote].sort((a: ScheduledMail, b: ScheduledMail): number => a.sendAt.localeCompare(b.sendAt));
  }

  /**
   * Takes back a message set to send later, from Orbit or from its service.
   * @param request Which, and whether to keep it as an unsent message to edit.
   * @returns Returns the unsent message when kept, else `null`.
   * @throws MailUnsupportedError when it already went.
   */
  public async cancelScheduled(request: CancelScheduledRequest): Promise<UnsentDraft | null> {
    const [where, key]: [string, string] = [
      request.id.slice(0, request.id.indexOf(':')),
      request.id.slice(request.id.indexOf(':') + 1),
    ];
    let mail: OutgoingMail | undefined;
    if (where === 'local') {
      const entry: OutboxEntry | undefined = await this.offline?.store.takeHeld(Number(key), this.now());
      mail = entry?.kind === OutboxKind.Send ? entry.payload.mail : undefined;
    } else {
      const record: ScheduledRecord | undefined = (await this.offline?.scheduled?.list(this.now()))?.find(
        (candidate: ScheduledRecord): boolean => candidate.scheduleId === key,
      );
      if (
        record !== undefined &&
        (await this.provider(await this.account(record.accountId)).cancelScheduledSend(key))
      ) {
        await this.offline?.scheduled?.remove(key);
        mail = record.mail;
      }
    }
    if (mail === undefined) {
      throw new MailUnsupportedError('That message already went.');
    }
    if (!request.keepAsDraft) {
      return null;
    }
    const kept: OutgoingMail = { ...mail, sendAt: undefined };
    const localId: LocalDraftId = createLocalDraftId();
    await this.localDrafts.save(localId, undefined, kept, this.now());
    return { localId, mail: kept, savedAt: new Date(this.now()).toISOString() };
  }

  /**
   * Hides a message from the inbox until a time, when it comes back unread. It is archived until
   * then; Orbit brings it back, so it comes late if Orbit isn't running then.
   * @param request The message and when.
   * @returns Returns `true`.
   */
  public async snooze(request: SnoozeRequest): Promise<boolean> {
    const until: number = Date.parse(request.until);
    if (!(until > this.now()) || this.offline?.snoozes === undefined) {
      throw new MailUnsupportedError('A snooze ends in the future.');
    }
    const summary: MailMessageSummary = await this.summary(request);
    const archived: BulkMailResult = await this.applyToMany({
      accountId: request.accountId,
      messageIds: [request.messageId],
      action: BulkAction.Archive,
    });
    await this.offline.snoozes.add({
      accountId: request.accountId,
      messageId: archived.moved[0]?.id ?? request.messageId,
      until,
      subject: summary.subject,
      sender: summary.from.name === '' ? summary.from.address : summary.from.name,
    });
    this.offline.wakeIn?.(until - this.now() + 250);
    return true;
  }

  /** Messages snoozed, soonest back first. */
  public async listSnoozed(): Promise<ReadonlyArray<SnoozedMail>> {
    return ((await this.offline?.snoozes?.list()) ?? []).map((record: SnoozeRecord): SnoozedMail => ({
      accountId: record.accountId,
      messageId: record.messageId,
      subject: record.subject,
      from: record.sender,
      until: new Date(record.until).toISOString(),
    }));
  }

  /**
   * Brings a snoozed message back now.
   * @param ref The message.
   * @returns Returns `true`.
   */
  public async unsnooze(ref: MessageRef): Promise<boolean> {
    const record: SnoozeRecord | undefined = (await this.offline?.snoozes?.list())?.find(
      (candidate: SnoozeRecord): boolean =>
        candidate.accountId === ref.accountId && candidate.messageId === ref.messageId,
    );
    if (record !== undefined) {
      await this.bringBack(record, false);
    }
    return true;
  }

  /** Brings back every snooze that is due, saying so when one comes back late. */
  public async wakeSnoozed(): Promise<void> {
    const snoozes: MailSnoozeStore | undefined = this.offline?.snoozes;
    if (snoozes === undefined) {
      return;
    }
    const now: number = this.now();
    for (const record of await snoozes.list()) {
      if (record.until > now) {
        this.offline?.wakeIn?.(record.until - now + 250);
        return;
      }
      try {
        await this.bringBack(record, now - record.until > lateSnoozeMilliseconds);
      } catch (error: unknown) {
        if (error instanceof NetworkError) {
          return;
        }
        this.logger.warn('mail', 'A snoozed message couldn’t come back.', error);
        await snoozes.remove(record.accountId, record.messageId);
      }
    }
  }

  // Back to the inbox, unread; a message that has gone meanwhile is simply forgotten.
  private async bringBack(record: SnoozeRecord, isLate: boolean): Promise<void> {
    const account: Account = await this.account(record.accountId);
    const provider: MailProvider = this.provider(account);
    const summary: MailMessageSummary | undefined = await this.cache.getSummary(account.id, record.messageId);
    const inbox: MailFolder | undefined = await this.cache.folderByRole(account.id, MailFolderRole.Inbox);
    if (summary !== undefined && inbox !== undefined) {
      let id: MailMessageId = summary.id;
      if (provider.folderModel === MailFolderModel.Labels) {
        await this.setLabel({ accountId: account.id, messageId: summary.id, folderId: inbox.id, isApplied: true });
      } else {
        const moved: BulkMailResult = await this.applyToMany({
          accountId: account.id,
          messageIds: [summary.id],
          action: BulkAction.Move,
          folderId: inbox.id,
        });
        id = moved.moved[0]?.id ?? summary.id;
      }
      await this.markRead({ accountId: account.id, messageId: id, isRead: false });
    }
    await this.offline?.snoozes?.remove(record.accountId, record.messageId);
    if (isLate) {
      this.offline?.refused(
        `“${record.subject || '(no subject)'}” came back from its snooze late, as Orbit wasn’t running when it was due.`,
      );
    }
  }

  // Hands a message to its service to send at a time, and notes it to list or cancel.
  private async handOverScheduled(
    account: Account,
    provider: MailProvider,
    mail: OutgoingMail,
    attachments: ReadonlyArray<OutgoingAttachment>,
    sendAt: number,
  ): Promise<void> {
    const scheduleId: string = randomUUID();
    await provider.scheduleSend(mail, await this.original(mail), attachments, scheduleId);
    await this.offline?.scheduled?.add({ scheduleId, accountId: account.id, sendAt, mail });
  }

  private queuedSendOf(mail: OutgoingMail, attachments: ReadonlyArray<OutgoingAttachment>): QueuedSend {
    return {
      mail,
      files: attachments.map((file: OutgoingAttachment): QueuedFile => ({
        name: file.name,
        contentType: file.contentType,
        base64: Buffer.from(file.bytes).toString('base64'),
        ...(file.contentId === undefined ? {} : { contentId: file.contentId }),
      })),
    };
  }

  /**
   * Fetches the text of an inbox's messages from the last two weeks that were never opened, a few
   * at a time, so they can be read on a train. Stops at the first that can't be fetched.
   * @param account The account.
   * @param inbox Its inbox.
   */
  public async fetchAhead(account: Account, inbox: MailFolder): Promise<void> {
    const since: string = new Date(this.now() - fetchAheadDays * 24 * 60 * 60 * 1000).toISOString();
    const waiting: ReadonlyArray<MailMessageSummary> = await this.cache.withoutDetail(
      { accountId: account.id, folderId: inbox.id },
      since,
      fetchAheadPerSync,
    );
    for (const message of waiting) {
      try {
        await this.details.load(account, message);
      } catch (error: unknown) {
        this.logger.warn('mail', 'Stopped fetching messages ahead.', error);
        return;
      }
    }
  }

  /** How much downloaded mail is kept, and the limit. */
  public async storage(): Promise<MailStorage> {
    return {
      usedBytes: await this.cache.downloadedBytes(),
      limitMegabytes: (await this.storageSettings?.read())?.limitMegabytes ?? defaultDownloadLimitMegabytes,
    };
  }

  /**
   * Sets the limit on downloaded mail, letting go of the longest unread at once if it is over.
   * @param limitMegabytes The limit.
   */
  public async setStorageLimit(limitMegabytes: number): Promise<boolean> {
    await this.storageSettings?.save({ limitMegabytes });
    await this.trimDownloads();
    return true;
  }

  /** Keeps downloaded mail under its limit, letting go of the longest unread first. */
  public async trimDownloads(): Promise<void> {
    const limit: number = (await this.storage()).limitMegabytes;
    await this.cache.trimDownloads(limit * 1024 * 1024);
  }

  /** Lets go of all downloaded message text; messages are fetched again when opened. */
  public async clearDownloads(): Promise<boolean> {
    await this.cache.clearDownloads();
    return true;
  }

  /**
   * Carries out what waits in the outbox, in the order it was done, while the services can be
   * reached. A change a service refuses for good (the message went elsewhere) is put back here
   * and the user told; a message that can't be sent goes back to their unsent messages.
   */
  public async runOutbox(): Promise<void> {
    if (this.offline === undefined) {
      return;
    }
    for (const entry of await this.offline.store.list()) {
      // Held for Undo or to send later: not yet, and never in the way of other changes.
      if (entry.notBefore !== undefined && entry.notBefore > this.now()) {
        continue;
      }
      try {
        if (entry.kind === OutboxKind.Send) {
          await this.replaySend(entry.accountId, entry.payload);
        } else {
          await this.replayBulk(entry.accountId, entry.payload);
        }
        await this.offline.store.remove(entry.id);
        this.offline.connection.markOnline();
      } catch (error: unknown) {
        if (error instanceof NetworkError) {
          this.offline.connection.markOffline();
          await this.offline.store.recordAttempt(entry.id, error.message);
          return;
        }
        await this.offline.store.remove(entry.id);
        await this.putBack(entry, error);
      }
      await this.onChanged(entry.accountId);
    }
  }

  // Whether a change must wait: the services can't be reached, or earlier changes still wait.
  private async mustWait(): Promise<boolean> {
    return (
      this.offline !== undefined &&
      (this.offline.connection.isOffline || (await this.offline.store.countWaiting(this.now())) > 0)
    );
  }

  // Shows a change made offline at once, and keeps it to make when the connection comes back.
  private async queueBulk(
    account: Account,
    provider: MailProvider,
    messages: ReadonlyArray<MailMessageSummary>,
    request: BulkMailRequest,
  ): Promise<BulkMailResult> {
    if (this.offline === undefined) {
      throw new MailUnsupportedError('Changes can’t wait for the connection here.');
    }
    const before: ReadonlyArray<MessageBefore> = await Promise.all(
      messages.map(async (message: MailMessageSummary): Promise<MessageBefore> => ({
        summary: message,
        folderIds: await this.cache.foldersOf(account.id, message.id),
      })),
    );
    await this.applyLocally(account, provider, before, request);
    await this.offline.store.addBulk(account.id, {
      request: { ...request, messageIds: messages.map((message: MailMessageSummary): MailMessageId => message.id) },
      before,
    });
    await this.onChanged(account.id);
    return { moved: [], failed: request.messageIds.length - messages.length };
  }

  // What a change would do to the copy kept here, done without the service.
  private async applyLocally(
    account: Account,
    provider: MailProvider,
    before: ReadonlyArray<MessageBefore>,
    request: BulkMailRequest,
  ): Promise<void> {
    const isLabelled: boolean = provider.folderModel === MailFolderModel.Labels;
    const destination: MailFolder | undefined = await this.localDestination(account, provider, request);
    const trash: MailFolder | undefined = await this.cache.folderByRole(account.id, MailFolderRole.Trash);
    for (const { summary, folderIds } of before) {
      switch (request.action) {
        case BulkAction.MarkRead:
        case BulkAction.MarkUnread:
          await this.cache.setRead(summary, request.action === BulkAction.MarkRead);
          break;
        case BulkAction.Flag:
        case BulkAction.Unflag:
          await this.cache.setFlagged(summary, request.action === BulkAction.Flag);
          break;
        default: {
          if (request.action === BulkAction.Delete && trash !== undefined && folderIds.includes(trash.id)) {
            await this.cache.delete(summary);
          } else if (destination !== undefined) {
            const from: MailFolderId = request.fromFolderId ?? summary.folderId;
            const archivesByLabel: boolean = request.action === BulkAction.Archive && isLabelled;
            await this.cache.move(summary, summary.id, {
              leavesAll: !isLabelled || destination.role === MailFolderRole.Trash,
              leaves: archivesByLabel ? folderIds.filter((id: MailFolderId): boolean => id !== destination.id) : [from],
              joins: [destination.id],
            });
          }
        }
      }
    }
  }

  // Where a move, archive, delete or junking takes messages; nothing for marks and flags.
  private async localDestination(
    account: Account,
    provider: MailProvider,
    request: BulkMailRequest,
  ): Promise<MailFolder | undefined> {
    switch (request.action) {
      case BulkAction.Archive:
        return this.cache.folderByRole(
          account.id,
          provider.folderModel === MailFolderModel.Labels ? MailFolderRole.All : MailFolderRole.Archive,
        );
      case BulkAction.Delete:
        return this.cache.folderByRole(account.id, MailFolderRole.Trash);
      case BulkAction.Move:
      case BulkAction.Junk:
      case BulkAction.NotJunk:
      case BulkAction.ReportPhishing:
        return this.destinationOf(account, request);
      default:
        return undefined;
    }
  }

  private async replaySend(accountId: AccountId, queued: QueuedSend): Promise<void> {
    const account: Account = await this.account(accountId);
    const attachments: ReadonlyArray<OutgoingAttachment> = queued.files.map((file: QueuedFile): OutgoingAttachment => ({
      name: file.name,
      contentType: file.contentType,
      bytes: Buffer.from(file.base64, 'base64'),
      ...(file.contentId === undefined ? {} : { contentId: file.contentId }),
    }));
    const provider: MailProvider = this.provider(account);
    const sendAt: number | undefined = queued.mail.sendAt === undefined ? undefined : Date.parse(queued.mail.sendAt);
    if (sendAt !== undefined && sendAt > this.now() + 60_000 && provider.canScheduleSend) {
      await this.handOverScheduled(account, provider, queued.mail, attachments, sendAt);
    } else {
      await provider.send(queued.mail, await this.original(queued.mail), attachments);
    }
    this.staging.release([...(queued.mail.attachments ?? []), ...(queued.mail.inlineImages ?? [])]);
    await this.contacts.noteWritten([...queued.mail.to, ...queued.mail.cc, ...queued.mail.bcc]);
    await this.forgetDraftOf(queued.mail, account);
    this.syncSoon();
  }

  // Makes a change done offline, from the messages as they were; the ids the service gives moved
  // messages replace the old ones here, and what it refuses is put back.
  private async replayBulk(accountId: AccountId, queued: QueuedBulk): Promise<void> {
    const account: Account = await this.account(accountId);
    const provider: MailProvider = this.provider(account);
    const request: BulkMailRequest = queued.request;
    const messages: ReadonlyArray<MailMessageSummary> = queued.before.map(
      (before: MessageBefore): MailMessageSummary => before.summary,
    );
    let outcomes: ReadonlyArray<BatchOutcome>;
    switch (request.action) {
      case BulkAction.MarkRead:
      case BulkAction.MarkUnread:
        outcomes = await provider.setReadMany(messages, request.action === BulkAction.MarkRead);
        break;
      case BulkAction.Flag:
      case BulkAction.Unflag:
        outcomes = await provider.setFlaggedMany(messages, request.action === BulkAction.Flag);
        break;
      case BulkAction.Archive:
        outcomes =
          provider.folderModel === MailFolderModel.Labels
            ? await provider.archiveMany(messages)
            : await provider.moveMany(messages, (await this.archiveFolder(account)).id, undefined);
        break;
      default:
        outcomes = await this.replayMoves(account, provider, queued);
    }
    for (const done of succeeded(outcomes)) {
      const current: MailMessageSummary | undefined = await this.cache.getSummary(account.id, done.message.id);
      if (current !== undefined && done.newId !== current.id) {
        await this.cache.move(current, done.newId, { leavesAll: false, leaves: [], joins: [] });
      }
    }
    const refused: ReadonlyArray<MessageBefore> = queued.before.filter((before: MessageBefore): boolean =>
      outcomes.some(
        (outcome: BatchOutcome): boolean => outcome.message.id === before.summary.id && outcome.newId === undefined,
      ),
    );
    if (refused.length > 0) {
      await this.undoLocally(account.id, refused);
      this.offline?.refused(
        refused.length === 1
          ? `A change made offline to “${refused[0]?.summary.subject ?? ''}” couldn’t be made, so it was put back.`
          : `${String(refused.length)} changes made offline couldn’t be made, so they were put back.`,
      );
    }
  }

  private async replayMoves(
    account: Account,
    provider: MailProvider,
    queued: QueuedBulk,
  ): Promise<ReadonlyArray<BatchOutcome>> {
    const request: BulkMailRequest = queued.request;
    if (request.action === BulkAction.Delete) {
      const trash: MailFolder | undefined = await this.cache.folderByRole(account.id, MailFolderRole.Trash);
      if (trash === undefined) {
        throw new MailNotFoundError('The account has no Deleted folder.');
      }
      const outcomes: Array<BatchOutcome> = [];
      const binned: Array<MailMessageSummary> = [];
      for (const before of queued.before) {
        if (before.folderIds.includes(trash.id)) {
          await provider.deletePermanently(before.summary);
          outcomes.push({ message: before.summary, newId: before.summary.id });
        } else {
          binned.push(before.summary);
        }
      }
      return [...outcomes, ...(await provider.moveMany(binned, trash.id, request.fromFolderId))];
    }
    const destination: MailFolder = await this.destinationOf(account, request);
    return provider.moveMany(
      queued.before.map((before: MessageBefore): MailMessageSummary => before.summary),
      destination.id,
      request.fromFolderId,
    );
  }

  private async archiveFolder(account: Account): Promise<MailFolder> {
    const archive: MailFolder | undefined = await this.cache.folderByRole(account.id, MailFolderRole.Archive);
    if (archive === undefined) {
      throw new MailNotFoundError('The account has no archive folder.');
    }
    return archive;
  }

  // Puts messages back as they were before a change made offline.
  private async undoLocally(accountId: AccountId, befores: ReadonlyArray<MessageBefore>): Promise<void> {
    for (const before of befores) {
      let current: MailMessageSummary | undefined = await this.cache.getSummary(accountId, before.summary.id);
      if (current === undefined) {
        await this.cache.saveSummary(before.summary);
        current = before.summary;
      }
      await this.cache.move(current, current.id, { leavesAll: true, leaves: [], joins: before.folderIds });
      const moved: MailMessageSummary = (await this.cache.getSummary(accountId, before.summary.id)) ?? current;
      if (moved.isRead !== before.summary.isRead) {
        await this.cache.setRead(moved, before.summary.isRead);
      }
      if (moved.isFlagged !== before.summary.isFlagged) {
        await this.cache.setFlagged(moved, before.summary.isFlagged);
      }
    }
  }

  // A change that can't be made goes back: a message to the user's unsent messages, other changes
  // undone here; either way the user is told.
  private async putBack(entry: OutboxEntry, error: unknown): Promise<void> {
    this.logger.warn('mail', 'A change made offline was refused.', error);
    if (entry.kind === OutboxKind.Send) {
      await this.localDrafts.save(createLocalDraftId(), undefined, entry.payload.mail, this.now());
      this.offline?.refused(
        `“${entry.payload.mail.subject || '(no subject)'}” couldn’t be sent, so it’s back with your unsent messages.`,
      );
      return;
    }
    await this.undoLocally(entry.accountId, entry.payload.before);
    this.offline?.refused('A change made offline couldn’t be made, so it was put back.');
  }

  /**
   * Keeps a file the user added to a message until it is sent.
   * @param request The file's name, type and bytes.
   * @returns Returns its id and size.
   */
  public stageAttachment(request: StageAttachmentRequest): StagedAttachment {
    return this.staging.stage(request);
  }

  public discardAttachment(id: StagedAttachmentId): boolean {
    this.staging.release([id]);
    return true;
  }

  /**
   * Saves a message being written: on this computer first, so a quit or crash loses nothing, then
   * in the account's Drafts folder, replacing its draft there each time. Offline, the copy here is
   * kept and the account's waits for the next save.
   * @param request What is written, and the ids it was saved under before.
   * @returns Returns where it is kept now.
   */
  public async autosaveDraft(request: DraftSaveRequest): Promise<DraftSaveResult> {
    const account: Account = await this.account(request.mail.accountId);
    const localId: LocalDraftId = request.localId ?? createLocalDraftId();
    const known: MailMessageId | undefined = request.remoteId ?? (await this.localDrafts.remoteIdOf(localId));
    await this.localDrafts.save(localId, known, request.mail, this.now());
    let remoteId: MailMessageId;
    try {
      const provider: MailProvider = this.provider(account);
      const original: MailMessageSummary | undefined = await this.original(request.mail);
      const attachments: ReadonlyArray<OutgoingAttachment> = await this.attachmentsOf(request.mail, account);
      remoteId =
        known === undefined
          ? await provider.saveDraft(request.mail, original, attachments)
          : await provider.updateDraft(known, request.mail, original, attachments);
    } catch (error: unknown) {
      this.logger.warn('mail', 'A draft was kept on this computer only.', error);
      return { localId, ...(known === undefined ? {} : { remoteId: known }), isOnAccount: false };
    }
    await this.localDrafts.setRemoteId(localId, remoteId);
    await this.syncDrafts(account);
    return { localId, remoteId, isOnAccount: true };
  }

  /**
   * Throws away a message being written, here and in the account's Drafts folder.
   * @param draft Its ids.
   * @returns Returns `true`.
   */
  public async discardDraft(draft: DraftRef): Promise<boolean> {
    const account: Account = await this.account(draft.accountId);
    const remoteId: MailMessageId | undefined =
      draft.remoteId ?? (draft.localId === undefined ? undefined : await this.localDrafts.remoteIdOf(draft.localId));
    if (draft.localId !== undefined) {
      await this.localDrafts.delete(draft.localId);
    }
    if (remoteId !== undefined) {
      await this.provider(account).deleteDraft(remoteId);
      await this.syncDrafts(account);
    }
    return true;
  }

  /** The messages being written when Orbit last closed, for accounts still connected. */
  public async listUnsent(): Promise<ReadonlyArray<UnsentDraft>> {
    const connected: ReadonlyArray<AccountId> = (await this.accounts.list(AccountCapability.Mail)).map(
      (account: Account): AccountId => account.id,
    );
    return (await this.localDrafts.list()).filter((draft: UnsentDraft): boolean =>
      connected.includes(draft.mail.accountId),
    );
  }

  public async saveDraft(mail: OutgoingMail): Promise<MailMessageId> {
    const account: Account = await this.account(mail.accountId);
    const id: MailMessageId = await this.provider(account).saveDraft(
      mail,
      await this.original(mail),
      await this.attachmentsOf(mail, account),
    );
    const drafts: MailFolder | undefined = await this.cache.folderByRole(account.id, MailFolderRole.Drafts);
    if (drafts !== undefined) {
      await this.synchronizer.syncFolder(account, drafts);
    }
    await this.onChanged(account.id);
    return id;
  }

  /**
   * Saves an attachment to Downloads, fetched a piece at a time, so a large file is never held
   * whole; a fetch that fails or is cancelled leaves no file behind.
   * @param request The attachment.
   * @param progress Hears how far it has got.
   * @param signal Cancels it.
   * @returns Returns the name of the file written.
   */
  public async saveAttachment(
    request: AttachmentRequest,
    progress: TransferProgress = (): void => undefined,
    signal: AbortSignal = new AbortController().signal,
  ): Promise<SavedAttachment> {
    const [provider, attachment]: readonly [MailProvider, MailAttachment] = await this.attachmentOf(request);
    const fileName: string = await this.saver.saveStreamed(
      attachment.name,
      async (write: AttachmentWriter): Promise<void> =>
        this.fetchInto(provider, request, attachment, write, progress, signal),
    );
    return { fileName };
  }

  /**
   * Saves an attachment where the user chose, a piece at a time.
   * @param request The attachment.
   * @param path Where, from the system's save dialog.
   * @param progress Hears how far it has got.
   * @param signal Cancels it.
   */
  public async saveAttachmentTo(
    request: AttachmentRequest,
    path: string,
    progress: TransferProgress,
    signal: AbortSignal,
  ): Promise<void> {
    const [provider, attachment]: readonly [MailProvider, MailAttachment] = await this.attachmentOf(request);
    await this.saver.saveStreamedTo(path, async (write: AttachmentWriter): Promise<void> =>
      this.fetchInto(provider, request, attachment, write, progress, signal),
    );
  }

  /**
   * Saves every file attached to a message (the pictures in its body aside) to Downloads.
   * @param ref The message.
   * @returns Returns the names of the files written.
   */
  public async saveAllAttachments(ref: MessageRef): Promise<SavedAttachments> {
    const account: Account = await this.account(ref.accountId);
    const detail: MailMessageDetail = await this.details.load(account, await this.summary(ref));
    const fileNames: Array<string> = [];
    for (const attachment of detail.attachments.filter((candidate: MailAttachment): boolean => !candidate.isInline)) {
      fileNames.push((await this.saveAttachment({ ...ref, attachmentId: attachment.id })).fileName);
    }
    return { fileNames };
  }

  /**
   * Opens an attachment in its default app, saved to Downloads (and marked as from the internet)
   * first. One that could run programs, or whose content isn't what its name says, opens only once
   * the user has confirmed it: the first ask answers with the risk instead.
   * @param request The attachment, and whether the user already confirmed.
   * @param progress Hears how far fetching it has got.
   * @param signal Cancels fetching it.
   * @returns Returns whether it opened, and the risk when it didn't.
   */
  public async openAttachment(
    request: OpenAttachmentRequest,
    progress: TransferProgress,
    signal: AbortSignal,
  ): Promise<OpenAttachmentResult> {
    const ref: AttachmentRequest = request.attachment;
    const key: string = `${ref.accountId}/${ref.messageId}/${ref.attachmentId}`;
    let saved: SavedForOpening | undefined = this.savedForOpening.get(key);
    if (saved === undefined) {
      const [provider, attachment]: readonly [MailProvider, MailAttachment] = await this.attachmentOf(ref);
      let head: Uint8Array = new Uint8Array();
      const fileName: string = await this.saver.saveStreamed(
        attachment.name,
        async (write: AttachmentWriter): Promise<void> =>
          this.fetchInto(
            provider,
            ref,
            attachment,
            async (piece: Uint8Array): Promise<void> => {
              if (head.length < 512) {
                head = Buffer.concat([head, piece.subarray(0, 512 - head.length)]);
              }
              await write(piece);
            },
            progress,
            signal,
          ),
      );
      saved = { fileName, risk: riskOfAttachment(attachment.name, attachment.contentType, head) };
      this.savedForOpening.set(key, saved);
    }
    const risk: AttachmentOpenRisk | undefined =
      saved.risk === undefined
        ? undefined
        : saved.risk === AttachmentRisk.Dangerous
          ? AttachmentOpenRisk.Dangerous
          : AttachmentOpenRisk.Mismatch;
    if (risk !== undefined && !request.isConfirmed) {
      return { isOpened: false, fileName: saved.fileName, risk };
    }
    if (this.fileOpener === undefined) {
      throw new MailUnsupportedError('Opening files is not set up.');
    }
    await this.fileOpener.open(this.saver.pathOf(saved.fileName));
    return { isOpened: true, fileName: saved.fileName, ...(risk === undefined ? {} : { risk }) };
  }

  /**
   * An attachment to preview inside Orbit: a picture (only what is really a PNG, JPEG, GIF or WebP)
   * or text to show, or a PDF opened in a window of its own. Anything larger than a preview should
   * hold, or of another kind, answers that it can't be previewed.
   * @param request The attachment.
   * @returns Returns what to show.
   */
  public async previewAttachment(request: AttachmentRequest): Promise<AttachmentPreview> {
    const [provider, attachment]: readonly [MailProvider, MailAttachment] = await this.attachmentOf(request);
    const none: AttachmentPreview = { kind: AttachmentPreviewKind.None, name: attachment.name };
    if (attachment.size > previewLimits.pdf) {
      return none;
    }
    const bytes: Uint8Array | undefined = await this.fetchUpTo(provider, request, attachment, previewLimits.pdf);
    if (bytes === undefined) {
      return none;
    }
    const picture: string | undefined = sniffImageType(bytes);
    if (picture !== undefined && bytes.length <= previewLimits.image) {
      return {
        kind: AttachmentPreviewKind.Image,
        name: attachment.name,
        dataUrl: `data:${picture};base64,${Buffer.from(bytes).toString('base64')}`,
      };
    }
    if (startsWithPdf(bytes)) {
      if (this.viewer === undefined) {
        return none;
      }
      const path: string = join(await this.viewer.newFolder(), safeFileName(attachment.name));
      await writeFile(path, bytes);
      await this.viewer.showPdf(path, attachment.name);
      return { kind: AttachmentPreviewKind.Pdf, name: attachment.name };
    }
    const text: string | undefined = bytes.length <= previewLimits.text ? readableText(attachment, bytes) : undefined;
    return text === undefined ? none : { kind: AttachmentPreviewKind.Text, name: attachment.name, text };
  }

  /**
   * Fetches an attachment the user pressed on into a folder of Orbit's own, ready to drag out.
   * @param request The attachment.
   * @returns Returns the file's path.
   */
  public async prepareDrag(request: AttachmentRequest): Promise<string> {
    const key: string = `${request.accountId}/${request.messageId}/${request.attachmentId}`;
    const ready: Promise<string> | undefined = this.dragFiles.get(key);
    if (ready !== undefined) {
      return ready;
    }
    if (this.viewer === undefined) {
      throw new MailUnsupportedError('Dragging attachments out is not set up.');
    }
    const viewer: AttachmentViewer = this.viewer;
    const fetching: Promise<string> = (async (): Promise<string> => {
      const [provider, attachment]: readonly [MailProvider, MailAttachment] = await this.attachmentOf(request);
      const path: string = join(await viewer.newFolder(), safeFileName(attachment.name));
      const file: FileHandle = await open(path, 'wx');
      try {
        await this.fetchInto(
          provider,
          request,
          attachment,
          async (piece: Uint8Array): Promise<void> => {
            await file.write(piece);
          },
          (): void => undefined,
          new AbortController().signal,
        );
      } finally {
        await file.close();
      }
      await this.quarantine?.mark(path);
      return path;
    })();
    this.dragFiles.set(key, fetching);
    fetching.catch((): void => {
      this.dragFiles.delete(key);
    });
    return fetching;
  }

  /**
   * Drags an attachment out of the window that asked, as a file (marked as from the internet).
   * @param request The attachment.
   * @param senderId The window.
   * @returns Returns `true`.
   */
  public async dragAttachment(request: AttachmentRequest, senderId: number): Promise<boolean> {
    const path: string = await this.prepareDrag(request);
    this.viewer?.startDrag(path, senderId);
    return true;
  }

  // An attachment whole, when it is no larger than a preview holds.
  private async fetchUpTo(
    provider: MailProvider,
    request: AttachmentRequest,
    attachment: MailAttachment,
    limit: number,
  ): Promise<Uint8Array | undefined> {
    const pieces: Array<Uint8Array> = [];
    let size: number = 0;
    const controller: AbortController = new AbortController();
    try {
      await this.fetchInto(
        provider,
        request,
        attachment,
        async (piece: Uint8Array): Promise<void> => {
          size += piece.length;
          if (size > limit) {
            controller.abort();
            return;
          }
          pieces.push(piece);
          await Promise.resolve();
        },
        (): void => undefined,
        controller.signal,
      );
    } catch (error: unknown) {
      if (controller.signal.aborted) {
        return undefined;
      }
      throw error;
    }
    return Buffer.concat(pieces);
  }

  /**
   * An attachment's name, as the sender gave it (untrusted), for Save As to start from.
   * @param request The attachment.
   * @returns Returns the name.
   */
  public async attachmentName(request: AttachmentRequest): Promise<string> {
    const [, attachment]: readonly [MailProvider, MailAttachment] = await this.attachmentOf(request);
    return attachment.name;
  }

  private async attachmentOf(request: AttachmentRequest): Promise<readonly [MailProvider, MailAttachment]> {
    const account: Account = await this.account(request.accountId);
    const summary: MailMessageSummary = await this.summary(request);
    const detail: MailMessageDetail = await this.details.load(account, summary);
    const attachment: MailAttachment | undefined = detail.attachments.find(
      (candidate: MailAttachment): boolean => candidate.id === request.attachmentId,
    );
    if (attachment === undefined) {
      throw new MailNotFoundError('There is no such attachment.');
    }
    return [this.provider(account), attachment];
  }

  // Hands each piece on as it comes, telling how far it has got.
  private async fetchInto(
    provider: MailProvider,
    request: AttachmentRequest,
    attachment: MailAttachment,
    write: AttachmentWriter,
    progress: TransferProgress,
    signal: AbortSignal,
  ): Promise<void> {
    let received: number = 0;
    await provider.downloadAttachment(
      request.messageId,
      attachment,
      async (piece: Uint8Array): Promise<void> => {
        signal.throwIfAborted();
        await write(piece);
        received += piece.length;
        progress(received, attachment.size);
      },
      signal,
    );
  }

  /**
   * Leaves the list a message came from the one-click way (RFC 8058), at the address in the
   * message's own `List-Unsubscribe` header as Orbit read it: never an address the window names.
   * The pretend inbox only pretends.
   * @param ref The message.
   * @returns Returns `true` once the list answered.
   */
  public async unsubscribe(ref: MessageRef): Promise<boolean> {
    const account: Account = await this.account(ref.accountId);
    const detail: MailMessageDetail = await this.details.load(account, await this.summary(ref));
    const web: string | undefined = detail.unsubscribe?.isOneClick === true ? detail.unsubscribe.web : undefined;
    if (web === undefined) {
      throw new MailUnsupportedError('This message can’t be unsubscribed from in one click.');
    }
    if (account.provider === AccountProvider.Pretend) {
      return true;
    }
    if (this.oneClick === undefined) {
      throw new MailUnsupportedError('Unsubscribing is not set up.');
    }
    await this.oneClick.post(web);
    return true;
  }

  /**
   * A message as it was sent, headers and all, for View Source; cut at two megabytes.
   * @param ref The message.
   * @returns Returns the source text.
   */
  public async source(ref: MessageRef): Promise<string> {
    const account: Account = await this.account(ref.accountId);
    const text: string = await this.provider(account).getSource(await this.summary(ref));
    return text.length > maximumSource ? `${text.slice(0, maximumSource)}\n\n[The rest is not shown.]` : text;
  }

  /**
   * Keeps a message printed to PDF in the Downloads folder.
   * @param title The message's subject, for the file's name.
   * @param bytes The PDF.
   * @returns Returns the file's name.
   */
  public async savePdf(title: string, bytes: Uint8Array): Promise<SavedAttachment> {
    const name: string = (title.trim() === '' ? 'Message' : title.trim()).slice(0, 120);
    return { fileName: await this.saver.save(safeFileName(`${name}.pdf`), bytes) };
  }

  /**
   * The text of the invitation (`.ics`) attached to a message.
   * @param ref The message.
   * @returns Returns the iCalendar text, as it came.
   */
  public async invitationText(ref: MessageRef): Promise<string> {
    const account: Account = await this.account(ref.accountId);
    const detail: MailMessageDetail = await this.details.load(account, await this.summary(ref));
    const invitation: MailAttachment | undefined = detail.attachments.find(isInvitationAttachment);
    if (invitation === undefined) {
      throw new MailNotFoundError('That message has no invitation attached.');
    }
    const content: AttachmentContent = await this.provider(account).getAttachment(ref.messageId, invitation.id);
    return new TextDecoder().decode(content.bytes);
  }

  /**
   * The whole conversation a message is part of, oldest first: every message kept of it, the
   * user's own replies from Sent among them, whichever folder each is in.
   * @param ref One of its messages.
   * @returns Returns its messages.
   */
  public async conversation(ref: MessageRef): Promise<ReadonlyArray<MailMessageSummary>> {
    const summary: MailMessageSummary = await this.summary(ref);
    return this.cache.threadMessages(summary.accountId, summary.threadId, maximumConversation);
  }

  /**
   * The pictures a message carries and shows in place, as `data:` addresses for the reading pane.
   * Only what the bytes really are counts: a PNG, JPEG, GIF or WebP, never an SVG (which can carry a
   * script) or a file that only claims to be a picture, and only so many and so big. Nothing is
   * fetched from the internet; the pictures come from the message's own service.
   * @param ref The message.
   * @returns Returns the pictures, by the name the body uses for each.
   */
  public async inlineImages(ref: MessageRef): Promise<ReadonlyArray<InlineImage>> {
    const account: Account = await this.account(ref.accountId);
    const summary: MailMessageSummary = await this.summary(ref);
    const detail: MailMessageDetail = await this.details.load(account, summary);
    return toInlineImages(await this.provider(account).inlineParts(summary, detail.attachments));
  }

  /**
   * Sends an invitation reply from an account. Only reached when the user answered an invitation.
   * @param accountId The account the invitation came to.
   * @param reply The reply.
   */
  public async sendCalendarMessage(accountId: AccountId, message: CalendarMessage): Promise<void> {
    await this.provider(await this.account(accountId)).sendCalendarMessage(message);
    this.syncSoon();
  }

  public async allowSenderImages(address: string): Promise<boolean> {
    await this.cache.trustSender(address, this.now());
    return true;
  }

  /**
   * People to suggest for what the user typed in an address field, never their own accounts.
   * @param request What was typed, and how many.
   * @returns Returns them, most used first.
   */
  public async suggestAddresses(request: SuggestAddressesRequest): Promise<ReadonlyArray<MailAddress>> {
    const own: ReadonlyArray<string> = (await this.accounts.list()).map((account: Account): string =>
      account.email.toLowerCase(),
    );
    return this.contacts.suggest(request.query, own, request.limit);
  }

  public async unreadCount(): Promise<number> {
    return this.cache.unreadInboxCount();
  }

  public async refresh(): Promise<boolean> {
    await this.syncNow();
    return true;
  }

  private async applyAction(
    account: Account,
    provider: MailProvider,
    messages: ReadonlyArray<MailMessageSummary>,
    request: BulkMailRequest,
  ): Promise<BulkMailResult> {
    switch (request.action) {
      case BulkAction.MarkRead:
      case BulkAction.MarkUnread: {
        const isRead: boolean = request.action === BulkAction.MarkRead;
        const outcomes: ReadonlyArray<BatchOutcome> = await provider.setReadMany(messages, isRead);
        for (const done of succeeded(outcomes)) {
          await this.cache.setRead(done.message, isRead);
        }
        return { moved: [], failed: outcomes.length - succeeded(outcomes).length };
      }
      case BulkAction.Flag:
      case BulkAction.Unflag: {
        const isFlagged: boolean = request.action === BulkAction.Flag;
        const outcomes: ReadonlyArray<BatchOutcome> = await provider.setFlaggedMany(messages, isFlagged);
        for (const done of succeeded(outcomes)) {
          await this.cache.setFlagged(done.message, isFlagged);
        }
        return { moved: [], failed: outcomes.length - succeeded(outcomes).length };
      }
      case BulkAction.Archive:
        return this.archiveAll(account, provider, messages);
      case BulkAction.Delete:
        return this.deleteAll(account, provider, messages, request.fromFolderId);
      case BulkAction.Move:
      case BulkAction.Junk:
      case BulkAction.NotJunk:
      case BulkAction.ReportPhishing: {
        const destination: MailFolder = await this.destinationOf(account, request);
        return this.moveAll(provider, messages, destination, request.fromFolderId, reports.get(request.action));
      }
    }
  }

  private async destinationOf(account: Account, request: BulkMailRequest): Promise<MailFolder> {
    if (request.action === BulkAction.Move && request.folderId !== undefined) {
      return this.folderOf({ accountId: account.id, folderId: request.folderId });
    }
    const role: MailFolderRole = request.action === BulkAction.NotJunk ? MailFolderRole.Inbox : MailFolderRole.Junk;
    const folder: MailFolder | undefined = await this.cache.folderByRole(account.id, role);
    if (folder === undefined) {
      throw new MailNotFoundError('The account has no such folder.');
    }
    return folder;
  }

  // Moves in one go, recording each message's folder before, as a single move does.
  private async moveAll(
    provider: MailProvider,
    messages: ReadonlyArray<MailMessageSummary>,
    destination: MailFolder,
    source: MailFolderId | undefined,
    report?: MailReport,
  ): Promise<BulkMailResult> {
    const moving: ReadonlyArray<MailMessageSummary> = messages.filter(
      (message: MailMessageSummary): boolean => (source ?? message.folderId) !== destination.id,
    );
    const outcomes: ReadonlyArray<BatchOutcome> =
      report === undefined
        ? await provider.moveMany(moving, destination.id, source)
        : await provider.reportMany(moving, report, destination.id, source);
    const isLabelled: boolean = provider.folderModel === MailFolderModel.Labels;
    const moved: Array<MovedMessage> = [];
    for (const done of succeeded(outcomes)) {
      const from: MailFolderId = source ?? done.message.folderId;
      const sourceFolder: MailFolder | undefined = await this.cache.folder({
        accountId: done.message.accountId,
        folderId: from,
      });
      await this.cache.move(done.message, done.newId, {
        leavesAll: !isLabelled || destination.role === MailFolderRole.Trash,
        leaves: sourceFolder?.role === MailFolderRole.All ? [] : [from],
        joins: [destination.id],
      });
      moved.push({ id: done.newId, fromFolderId: from });
    }
    return { moved, failed: outcomes.length - moved.length };
  }

  private async archiveAll(
    account: Account,
    provider: MailProvider,
    messages: ReadonlyArray<MailMessageSummary>,
  ): Promise<BulkMailResult> {
    if (provider.folderModel === MailFolderModel.OneFolder) {
      const archive: MailFolder | undefined = await this.cache.folderByRole(account.id, MailFolderRole.Archive);
      if (archive === undefined) {
        throw new MailNotFoundError('The account has no archive folder.');
      }
      return this.moveAll(provider, messages, archive, undefined);
    }
    const inbox: MailFolder | undefined = await this.cache.folderByRole(account.id, MailFolderRole.Inbox);
    const all: MailFolder | undefined = await this.cache.folderByRole(account.id, MailFolderRole.All);
    if (inbox === undefined) {
      return { moved: [], failed: 0 };
    }
    const outcomes: ReadonlyArray<BatchOutcome> = await provider.archiveMany(messages);
    for (const done of succeeded(outcomes)) {
      await this.cache.move(done.message, done.newId, {
        leavesAll: false,
        leaves: [inbox.id],
        joins: all === undefined ? [] : [all.id],
      });
    }
    return {
      moved: succeeded(outcomes).map((done: SucceededOutcome): MovedMessage => ({
        id: done.newId,
        fromFolderId: inbox.id,
      })),
      failed: outcomes.length - succeeded(outcomes).length,
    };
  }

  // Into the bin, or for good for messages already there (which can't be undone).
  private async deleteAll(
    account: Account,
    provider: MailProvider,
    messages: ReadonlyArray<MailMessageSummary>,
    source: MailFolderId | undefined,
  ): Promise<BulkMailResult> {
    const trash: MailFolder | undefined = await this.cache.folderByRole(account.id, MailFolderRole.Trash);
    let failed: number = 0;
    const binned: Array<MailMessageSummary> = [];
    for (const message of messages) {
      const folders: ReadonlyArray<MailFolderId> = await this.cache.foldersOf(account.id, message.id);
      if (trash === undefined || folders.includes(trash.id)) {
        try {
          await provider.deletePermanently(message);
          await this.cache.delete(message);
        } catch {
          failed++;
        }
      } else {
        binned.push(message);
      }
    }
    if (trash === undefined || binned.length === 0) {
      return { moved: [], failed };
    }
    const result: BulkMailResult = await this.moveAll(provider, binned, trash, source);
    return { moved: result.moved, failed: failed + result.failed };
  }

  // Gmail's archive takes the Inbox label off and nothing else; the message stays in All Mail.
  private async archiveLabelled(summary: MailMessageSummary, provider: MailProvider): Promise<MailMessageId> {
    const inbox: MailFolder | undefined = await this.cache.folderByRole(summary.accountId, MailFolderRole.Inbox);
    const all: MailFolder | undefined = await this.cache.folderByRole(summary.accountId, MailFolderRole.All);
    const folders: ReadonlyArray<MailFolderId> = await this.cache.foldersOf(summary.accountId, summary.id);
    if (inbox === undefined || !folders.includes(inbox.id)) {
      return summary.id;
    }
    const newId: MailMessageId = await provider.archive(summary);
    await this.cache.move(summary, newId, {
      leavesAll: false,
      leaves: [inbox.id],
      joins: all === undefined ? [] : [all.id],
    });
    await this.onChanged(summary.accountId);
    return newId;
  }

  // The files a message names, refused before anything is sent when they add up to more than the
  // account's service takes.
  private async attachmentsOf(mail: OutgoingMail, account: Account): Promise<ReadonlyArray<OutgoingAttachment>> {
    const inline: ReadonlyArray<OutgoingAttachment> = this.staging
      .resolve(mail.inlineImages ?? [])
      .map((picture: OutgoingAttachment, index: number): OutgoingAttachment => {
        // Only pictures a mail app shows safely; an SVG can carry a script.
        if (!/^image\/(png|jpeg|gif|webp)$/.test(picture.contentType)) {
          throw new MailUnsupportedError('A picture in a message is a PNG, JPEG, GIF or WebP.');
        }
        return { ...picture, contentId: inlineImageContentId(mail.inlineImages?.[index] ?? '') };
      });
    const attachments: ReadonlyArray<OutgoingAttachment> = [
      ...this.staging.resolve(mail.attachments ?? []),
      ...inline,
      ...(await this.forwardedOf(mail, account)),
    ];
    const total: number = attachments.reduce(
      (sum: number, attachment: OutgoingAttachment): number => sum + attachment.bytes.byteLength,
      0,
    );
    if (total > attachmentLimitFor(account.provider)) {
      throw new MailAttachmentsTooLargeError('The attachments are larger than the account takes.');
    }
    return attachments;
  }

  // A forward's files come from its original, and only files the original has: a window names
  // them by the original's own attachment ids, never anything else.
  private async forwardedOf(mail: OutgoingMail, account: Account): Promise<ReadonlyArray<OutgoingAttachment>> {
    const ids: ReadonlyArray<MailAttachmentId> = mail.forwardedAttachments ?? [];
    if (ids.length === 0) {
      return [];
    }
    if (mail.mode !== ComposeMode.Forward || mail.original === undefined) {
      throw new MailUnsupportedError('Only a forward carries its original’s files.');
    }
    const original: MailMessageSummary = await this.summary({ accountId: mail.accountId, messageId: mail.original });
    const detail: MailMessageDetail = await this.details.load(account, original);
    const forwarded: Array<OutgoingAttachment> = [];
    for (const id of ids) {
      const attachment: MailAttachment | undefined = detail.attachments.find(
        (candidate: MailAttachment): boolean => candidate.id === id,
      );
      if (attachment === undefined) {
        throw new MailNotFoundError('The forwarded message has no such attachment.');
      }
      const content: AttachmentContent = await this.provider(account).getAttachment(original.id, id);
      forwarded.push({
        name: safeFileName(attachment.name),
        contentType: safeContentType(attachment.contentType),
        bytes: content.bytes,
      });
    }
    return forwarded;
  }

  // A sent message's draft goes: the copy here at once, the account's as soon as it can.
  private async forgetDraftOf(mail: OutgoingMail, account: Account): Promise<void> {
    const remoteId: MailMessageId | undefined =
      mail.draftRemoteId ??
      (mail.draftLocalId === undefined ? undefined : await this.localDrafts.remoteIdOf(mail.draftLocalId));
    if (mail.draftLocalId !== undefined) {
      await this.localDrafts.delete(mail.draftLocalId);
    }
    if (remoteId === undefined) {
      return;
    }
    try {
      await this.provider(account).deleteDraft(remoteId);
      await this.syncDrafts(account);
    } catch (error: unknown) {
      // The message went; a draft left behind is harmless and the user can delete it.
      this.logger.warn('mail', 'A sent message’s draft could not be deleted.', error);
    }
  }

  private async syncDrafts(account: Account): Promise<void> {
    const drafts: MailFolder | undefined = await this.cache.folderByRole(account.id, MailFolderRole.Drafts);
    if (drafts !== undefined) {
      await this.synchronizer.syncFolder(account, drafts);
    }
    await this.onChanged(account.id);
  }

  private async original(mail: OutgoingMail): Promise<MailMessageSummary | undefined> {
    if (mail.mode === ComposeMode.New || mail.original === undefined) {
      return undefined;
    }
    return this.summary({ accountId: mail.accountId, messageId: mail.original });
  }

  private async account(accountId: AccountId): Promise<Account> {
    const account: Account | undefined = await this.accounts.get(accountId);
    if (account === undefined) {
      throw new MailNotFoundError('That account is not connected.');
    }
    return account;
  }

  private async summary(ref: MessageRef): Promise<MailMessageSummary> {
    const summary: MailMessageSummary | undefined = await this.cache.getSummary(ref.accountId, ref.messageId);
    if (summary === undefined) {
      throw new MailNotFoundError('That message is not in Orbit’s copy of the mailbox.');
    }
    return summary;
  }

  private async folderOf(ref: MailFolderRef): Promise<MailFolder> {
    const folder: MailFolder | undefined = await this.cache.folder(ref);
    if (folder === undefined) {
      throw new MailNotFoundError('There is no such folder.');
    }
    return folder;
  }

  private provider(account: Account): MailProvider {
    return this.providers.for(account);
  }

  // Only the user's own folders can be renamed, moved or deleted.
  private async ownFolder(ref: MailFolderRef): Promise<MailFolder> {
    const folder: MailFolder = await this.folderOf(ref);
    if (folder.role !== MailFolderRole.Other) {
      throw new MailUnsupportedError('Only your own folders can be changed.');
    }
    return folder;
  }

  // New folders go inside the user's own, or the inbox where folders hold messages one at a time.
  private async parentFolder(provider: MailProvider, ref: MailFolderRef): Promise<MailFolder> {
    const parent: MailFolder = await this.folderOf(ref);
    const isInbox: boolean = parent.role === MailFolderRole.Inbox && provider.folderModel === MailFolderModel.OneFolder;
    if (parent.role !== MailFolderRole.Other && !isInbox) {
      throw new MailUnsupportedError('Folders go inside your own folders.');
    }
    return parent;
  }

  // Whether a folder is the other, or somewhere inside it.
  private async isWithin(folder: MailFolder, ancestor: MailFolder): Promise<boolean> {
    let current: MailFolder | undefined = folder;
    for (let depth: number = 0; current !== undefined && depth < maximumFolderDepth; depth++) {
      if (current.id === ancestor.id) {
        return true;
      }
      current =
        current.parentId === undefined
          ? undefined
          : await this.cache.folder({ accountId: folder.accountId, folderId: current.parentId });
    }
    return false;
  }

  private async refreshFolders(account: Account, provider: MailProvider): Promise<void> {
    await this.cache.saveFolders(account.id, await provider.listFolders());
    await this.onChanged(account.id);
  }
}
