import type { DefaultBrowserState } from '@shared/browser/default-browser-state';
import { PreviewMailboxSettings } from './preview-mailbox-settings';
import type { HeldSendRef } from '@shared/mail/held-send-ref';
import type { ScheduledMail } from '@shared/mail/scheduled-mail';
import type { CancelScheduledRequest } from '@shared/mail/cancel-scheduled-request';
import type { SnoozeRequest } from '@shared/mail/snooze-request';
import type { SnoozedMail } from '@shared/mail/snoozed-mail';
import type { MailStorage } from '@shared/mail/mail-storage';
import type { StorageLimitRequest } from '@shared/mail/storage-limit-request';
import type { OutboxNoticeListener } from '@shared/mail/outbox-notice-listener';
import { defaultDownloadLimitMegabytes } from '@shared/mail/default-download-limit-megabytes';
import type { AttachmentPreview } from '@shared/mail/attachment-preview';
import { AttachmentPreviewKind } from '@shared/mail/attachment-preview-kind';
import type { SavedAttachments } from '@shared/mail/saved-attachments';
import type { SaveAsResult } from '@shared/mail/save-as-result';
import type { OpenAttachmentRequest } from '@shared/mail/open-attachment-request';
import type { OpenAttachmentResult } from '@shared/mail/open-attachment-result';
import { AttachmentOpenRisk } from '@shared/mail/attachment-open-risk';
import type { TransferRef } from '@shared/mail/transfer-ref';
import type { AttachmentProgressListener } from '@shared/mail/attachment-progress-listener';
import type { MailAttachment } from '@shared/mail/mail-attachment';
import type { PrintRequest } from '@shared/mail/print-request';
import { pretendAccount } from '@shared/accounts/pretend-account';
import type { MailApi } from '@shared/ipc/mail-api';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';
import type { AddedInvitation } from '@shared/mail/added-invitation';
import type { AnswerInvitationRequest } from '@shared/mail/answer-invitation-request';
import type { AttachmentRequest } from '@shared/mail/attachment-request';
import type { ComposeSettings } from '@shared/mail/compose-settings';
import { BulkAction } from '@shared/mail/bulk-action';
import type { BulkMailRequest } from '@shared/mail/bulk-mail-request';
import type { BulkMailResult } from '@shared/mail/bulk-mail-result';
import type { CopiedMessage } from '@shared/mail/copied-message';
import type { MovedMessage } from '@shared/mail/moved-message';
import { FolderAction } from '@shared/mail/folder-action';
import type { MailNotificationSettings } from '@shared/mail/mail-notification-settings';
import { mailNotificationDefaults } from '@shared/mail/mail-notification-defaults';
import type { MessageRefListener } from '@shared/mail/message-ref-listener';
import type { InlineImage } from '@shared/mail/inline-image';
import { sniffImageType } from '@shared/files/sniff-image-type';
import type { CreateFolderRequest } from '@shared/mail/create-folder-request';
import type { MailFolderRef } from '@shared/mail/mail-folder-ref';
import type { MoveFolderRequest } from '@shared/mail/move-folder-request';
import type { RenameFolderRequest } from '@shared/mail/rename-folder-request';
import type { FolderActionRequest } from '@shared/mail/folder-action-request';
import type { FolderActionResult } from '@shared/mail/folder-action-result';
import type { DraftRef } from '@shared/mail/draft-ref';
import type { DraftSaveRequest } from '@shared/mail/draft-save-request';
import type { DraftSaveResult } from '@shared/mail/draft-save-result';
import type { LocalDraftId } from '@shared/mail/local-draft-id';
import { localDraftIdSchema } from '@shared/mail/local-draft-id-schema';
import type { UnsentDraft } from '@shared/mail/unsent-draft';
import type { InvitationAnswer } from '@shared/mail/invitation-answer';
import type { FlagMessageRequest } from '@shared/mail/flag-message-request';
import type { ListMessagesRequest } from '@shared/mail/list-messages-request';
import type { LoadOlderRequest } from '@shared/mail/load-older-request';
import type { LoadOlderResult } from '@shared/mail/load-older-result';
import type { MailChangeListener } from '@shared/mail/mail-change-listener';
import type { MailFolder } from '@shared/mail/mail-folder';
import type { MailFolderId } from '@shared/mail/mail-folder-id';
import { MailFolderRole } from '@shared/mail/mail-folder-role';
import type { MailMessage } from '@shared/mail/mail-message';
import type { MailMessageId } from '@shared/mail/mail-message-id';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import { MailSendFailure } from '@shared/mail/mail-send-failure';
import type { MailSendResult } from '@shared/mail/mail-send-result';
import type { MailSignature } from '@shared/mail/mail-signature';
import type { MarkReadRequest } from '@shared/mail/mark-read-request';
import type { MessageRef } from '@shared/mail/message-ref';
import type { MoveMessageRequest } from '@shared/mail/move-message-request';
import type { OutgoingMail } from '@shared/mail/outgoing-mail';
import type { PretendFile } from '@shared/mail/pretend/pretend-file';
import { PretendMailbox } from '@shared/mail/pretend/pretend-mailbox';
import { PretendSendRefusedError } from '@shared/mail/pretend/pretend-send-refused-error';
import type { SavedAttachment } from '@shared/mail/saved-attachment';
import type { SearchMailRequest } from '@shared/mail/search-mail-request';
import type { ServerSearchResult } from '@shared/mail/server-search-result';
import type { SenderRequest } from '@shared/mail/sender-request';
import type { SetLabelRequest } from '@shared/mail/set-label-request';
import type { SuggestAddressesRequest } from '@shared/mail/suggest-addresses-request';
import type { MailAddress } from '@shared/mail/mail-address';
import { isStagedAttachmentId } from '@shared/mail/is-staged-attachment-id';
import type { StageAttachmentRequest } from '@shared/mail/stage-attachment-request';
import type { StagedAttachment } from '@shared/mail/staged-attachment';
import type { StagedAttachmentId } from '@shared/mail/staged-attachment-id';
import type { StagedAttachmentRef } from '@shared/mail/staged-attachment-ref';

/**
 * The pretend inbox in memory, for {@link PreviewOrbitBridge}: the same messages the main process's
 * pretend account has, so the mail screens work in tests and in a plain browser.
 */
export class PreviewMail implements MailApi {
  public readonly sent: Array<OutgoingMail> = [];
  public readonly savedAttachments: Array<string> = [];
  /** What was handed to the calendar, to-dos and notes, as `<what>:<message id>`. */
  public readonly handedOff: Array<string> = [];
  public readonly mailbox: PretendMailbox = new PretendMailbox(pretendAccount, new Date());
  /** Makes the next send fail this way, as if offline or signed out; for tests. */
  public nextSendFailure: MailSendFailure | undefined = undefined;
  public readonly mailboxSettings: PreviewMailboxSettings = new PreviewMailboxSettings();

  private readonly trustedSenders: Set<string> = new Set<string>();
  private readonly staged: Map<string, StageAttachmentRequest> = new Map<string, StageAttachmentRequest>();
  private nextStaged: number = 1;
  private composeSettings: ComposeSettings = { isReplyBelowQuote: false, undoSendSeconds: 0 };
  private notificationSettings: MailNotificationSettings = mailNotificationDefaults;
  private readonly openListeners: Set<MessageRefListener> = new Set<MessageRefListener>();
  private readonly unsent: Map<string, UnsentDraft> = new Map<string, UnsentDraft>();
  private readonly signatures: Map<string, MailSignature> = new Map<string, MailSignature>();
  private readonly listeners: Set<MailChangeListener> = new Set<MailChangeListener>();

  public async listFolders(): Promise<ReadonlyArray<MailFolder>> {
    return Promise.resolve(this.mailbox.folders());
  }

  public async listMessages(request: ListMessagesRequest): Promise<ReadonlyArray<MailMessageSummary>> {
    const folder: MailFolderId | undefined = request.folder?.folderId ?? this.mailbox.folderFor(MailFolderRole.Inbox);
    return Promise.resolve(folder === undefined ? [] : this.mailbox.messages(folder).slice(0, request.limit));
  }

  public async search(request: SearchMailRequest): Promise<ReadonlyArray<MailMessageSummary>> {
    return Promise.resolve(
      this.mailbox.searchAll(request.query, request.filters, request.folder?.folderId, request.limit),
    );
  }

  public async searchServer(request: SearchMailRequest): Promise<ServerSearchResult> {
    return Promise.resolve({
      messages: this.mailbox.searchAll(request.query, request.filters, request.folder?.folderId, request.limit),
      isPartial: false,
    });
  }

  public async getMessage(request: MessageRef): Promise<MailMessage> {
    const message: MailMessage | undefined = this.mailbox.message(request.messageId);
    if (message === undefined) {
      throw new Error('There is no such message.');
    }
    return Promise.resolve({
      ...message,
      remoteImagesAllowed: this.trustedSenders.has(message.from.address.toLowerCase()),
    });
  }

  public async markRead(request: MarkReadRequest): Promise<boolean> {
    return this.changed(this.mailbox.setRead(request.messageId, request.isRead));
  }

  public async flag(request: FlagMessageRequest): Promise<boolean> {
    return this.changed(this.mailbox.setFlagged(request.messageId, request.isFlagged));
  }

  public async move(request: MoveMessageRequest): Promise<MailMessageId> {
    await this.changed(this.mailbox.move(request.messageId, request.folderId));
    return request.messageId;
  }

  public async archive(request: MessageRef): Promise<MailMessageId> {
    const archive: MailFolderId | undefined = this.mailbox.folderFor(MailFolderRole.Archive);
    await this.changed(archive !== undefined && this.mailbox.move(request.messageId, archive));
    return request.messageId;
  }

  // The pretend inbox files each message in one folder, as Outlook does.
  public async setLabel(_request: SetLabelRequest): Promise<boolean> {
    return Promise.reject(new Error('The pretend inbox has no labels.'));
  }

  public async applyToMany(request: BulkMailRequest): Promise<BulkMailResult> {
    const moved: Array<MovedMessage> = [];
    let failed: number = 0;
    for (const id of request.messageIds) {
      const message: MailMessage | undefined = this.mailbox.message(id);
      const target: MailFolderId | undefined = this.targetOf(request);
      if (message === undefined) {
        failed++;
      } else if (request.action === BulkAction.MarkRead || request.action === BulkAction.MarkUnread) {
        this.mailbox.setRead(id, request.action === BulkAction.MarkRead);
      } else if (request.action === BulkAction.Flag || request.action === BulkAction.Unflag) {
        this.mailbox.setFlagged(id, request.action === BulkAction.Flag);
      } else if (target !== undefined && this.mailbox.move(id, target)) {
        moved.push({ id, fromFolderId: message.folderId });
      } else {
        failed++;
      }
    }
    await this.changed(true);
    return { moved, failed };
  }

  public async applyToFolder(request: FolderActionRequest): Promise<FolderActionResult> {
    const folder: MailFolder | undefined = this.mailbox
      .folders()
      .find((candidate: MailFolder): boolean => candidate.id === request.folder.folderId);
    const isEmptying: boolean = request.action === FolderAction.Empty;
    if (
      folder === undefined ||
      (isEmptying && folder.role !== MailFolderRole.Trash && folder.role !== MailFolderRole.Junk)
    ) {
      return Promise.reject(new Error('Only Deleted Items and Junk can be emptied.'));
    }
    let done: number = 0;
    for (const message of this.mailbox.messages(folder.id)) {
      if (isEmptying) {
        this.mailbox.deleteForGood(message.id);
        done++;
      } else if (!message.isRead) {
        this.mailbox.setRead(message.id, true);
        done++;
      }
    }
    await this.changed(true);
    return { done, failed: 0 };
  }

  public async createFolder(request: CreateFolderRequest): Promise<boolean> {
    return this.changed(this.mailbox.createFolder(request.name, request.parentId) !== undefined);
  }

  public async renameFolder(request: RenameFolderRequest): Promise<boolean> {
    return this.changed(this.mailbox.renameFolder(request.folder.folderId, request.name));
  }

  public async moveFolder(request: MoveFolderRequest): Promise<boolean> {
    return this.changed(this.mailbox.moveFolder(request.folder.folderId, request.parentId));
  }

  public async deleteFolder(folder: MailFolderRef): Promise<boolean> {
    return this.changed(this.mailbox.deleteFolder(folder.folderId));
  }

  public async delete(request: MessageRef): Promise<boolean> {
    return this.changed(this.mailbox.delete(request.messageId));
  }

  public async send(mail: OutgoingMail): Promise<MailSendResult> {
    if (mail.sendAt !== undefined && Date.parse(mail.sendAt) > Date.now() + 60_000) {
      this.scheduledMail.push({ id: this.nextScheduled++, mail });
      return { isSent: true, scheduledFor: mail.sendAt, isHeldByOrbit: true };
    }
    const failure: MailSendFailure | undefined = this.nextSendFailure;
    if (failure !== undefined) {
      this.nextSendFailure = undefined;
      return { isSent: false, failure };
    }
    const files: ReadonlyArray<StageAttachmentRequest | undefined> = (mail.attachments ?? []).map(
      (id: StagedAttachmentId): StageAttachmentRequest | undefined => this.staged.get(id),
    );
    if (files.some((file: StageAttachmentRequest | undefined): boolean => file === undefined)) {
      return { isSent: false, failure: MailSendFailure.AttachmentMissing };
    }
    try {
      this.mailbox.send(
        mail,
        new Date(),
        files.filter((file: StageAttachmentRequest | undefined): file is StageAttachmentRequest => file !== undefined),
      );
    } catch (error: unknown) {
      if (error instanceof PretendSendRefusedError) {
        return { isSent: false, failure: MailSendFailure.Refused };
      }
      throw error;
    }
    this.sent.push(mail);
    if (mail.draftLocalId !== undefined) {
      this.unsent.delete(mail.draftLocalId);
    }
    if (mail.draftRemoteId !== undefined) {
      this.mailbox.deleteDraft(mail.draftRemoteId);
    }
    await this.changed(true);
    return { isSent: true };
  }

  public async saveDraft(mail: OutgoingMail): Promise<MailMessageId> {
    const id: MailMessageId = this.mailbox.saveDraft(mail, new Date());
    await this.changed(true);
    return id;
  }

  public async stageAttachment(request: StageAttachmentRequest): Promise<StagedAttachment> {
    const id: string = `staged-${String(this.nextStaged++).padStart(32, '0')}`;
    if (!isStagedAttachmentId(id)) {
      throw new Error('Not a staged id.');
    }
    this.staged.set(id, request);
    return Promise.resolve({
      id,
      name: request.name,
      contentType: request.contentType,
      size: request.bytes.byteLength,
    });
  }

  public async discardAttachment(request: StagedAttachmentRef): Promise<boolean> {
    return Promise.resolve(this.staged.delete(request.id));
  }

  public async suggestAddresses(request: SuggestAddressesRequest): Promise<ReadonlyArray<MailAddress>> {
    const typed: string = request.query.trim().toLowerCase();
    const seen: Map<string, MailAddress> = new Map<string, MailAddress>();
    for (const message of this.mailbox.allMessages()) {
      for (const person of [message.from, ...message.to]) {
        const matches: boolean =
          person.address.toLowerCase().startsWith(typed) ||
          person.name
            .toLowerCase()
            .split(/\s+/)
            .some((word: string): boolean => word.startsWith(typed));
        if (typed !== '' && matches && person.address !== pretendAccount.email) {
          seen.set(person.address.toLowerCase(), person);
        }
      }
    }
    return Promise.resolve([...seen.values()].slice(0, request.limit));
  }

  public async autosaveDraft(request: DraftSaveRequest): Promise<DraftSaveResult> {
    const localId: LocalDraftId =
      request.localId ?? localDraftIdSchema.parse(`draft-${String(this.nextStaged++).padStart(32, '0')}`);
    const before: MailMessageId | undefined = request.remoteId ?? this.unsent.get(localId)?.remoteId;
    if (before !== undefined) {
      this.mailbox.deleteDraft(before);
    }
    const remoteId: MailMessageId = this.mailbox.saveDraft(request.mail, new Date());
    this.unsent.set(localId, { localId, remoteId, mail: request.mail, savedAt: new Date().toISOString() });
    await this.changed(true);
    return { localId, remoteId, isOnAccount: true };
  }

  public async discardDraft(draft: DraftRef): Promise<boolean> {
    const remoteId: MailMessageId | undefined =
      draft.remoteId ?? (draft.localId === undefined ? undefined : this.unsent.get(draft.localId)?.remoteId);
    if (draft.localId !== undefined) {
      this.unsent.delete(draft.localId);
    }
    if (remoteId !== undefined) {
      this.mailbox.deleteDraft(remoteId);
    }
    return this.changed(true);
  }

  public async listUnsent(): Promise<ReadonlyArray<UnsentDraft>> {
    return Promise.resolve([...this.unsent.values()]);
  }

  /** The pretend inbox lists every message at once, so there is never older mail to fetch. */
  public async loadOlder(_request: LoadOlderRequest): Promise<LoadOlderResult> {
    return Promise.resolve({ isAtEnd: true });
  }

  public async getComposeSettings(): Promise<ComposeSettings> {
    return Promise.resolve(this.composeSettings);
  }

  public async saveComposeSettings(settings: ComposeSettings): Promise<boolean> {
    this.composeSettings = settings;
    return Promise.resolve(true);
  }

  public async listSignatures(): Promise<ReadonlyArray<MailSignature>> {
    return Promise.resolve([
      this.signatures.get(pretendAccount.id) ?? { accountId: pretendAccount.id, text: '', isOnReplies: false },
    ]);
  }

  public async saveSignature(signature: MailSignature): Promise<boolean> {
    this.signatures.set(signature.accountId, signature);
    return Promise.resolve(true);
  }

  public async saveAttachment(request: AttachmentRequest): Promise<SavedAttachment> {
    const file: PretendFile | undefined = this.mailbox.attachment(request.messageId, request.attachmentId);
    if (file === undefined) {
      throw new Error('There is no such attachment.');
    }
    this.savedAttachments.push(file.name);
    return Promise.resolve({ fileName: file.name });
  }

  public async saveAllAttachments(ref: MessageRef): Promise<SavedAttachments> {
    const files: ReadonlyArray<string> = (this.mailbox.message(ref.messageId)?.attachments ?? [])
      .filter((attachment: MailAttachment): boolean => !attachment.isInline)
      .map((attachment: MailAttachment): string => attachment.name);
    this.savedAttachments.push(...files);
    return Promise.resolve({ fileNames: files });
  }

  public async saveAttachmentAs(request: AttachmentRequest): Promise<SaveAsResult> {
    const saved: SavedAttachment = await this.saveAttachment(request);
    return { isSaved: true, fileName: saved.fileName };
  }

  /** Attachments opened in their default apps, for tests. */
  public readonly openedAttachments: Array<string> = [];

  public async openAttachment(request: OpenAttachmentRequest): Promise<OpenAttachmentResult> {
    const file: PretendFile | undefined = this.mailbox.attachment(
      request.attachment.messageId,
      request.attachment.attachmentId,
    );
    if (file === undefined) {
      return Promise.reject(new Error('There is no such attachment.'));
    }
    const isRisky: boolean = /\.(app|exe|pkg|dmg|sh|command)$/i.test(file.name);
    if (isRisky && !request.isConfirmed) {
      return { isOpened: false, fileName: file.name, risk: AttachmentOpenRisk.Dangerous };
    }
    this.openedAttachments.push(file.name);
    return { isOpened: true, fileName: file.name };
  }

  public async previewAttachment(request: AttachmentRequest): Promise<AttachmentPreview> {
    const file: PretendFile | undefined = this.mailbox.attachment(request.messageId, request.attachmentId);
    if (file === undefined) {
      return Promise.reject(new Error('There is no such attachment.'));
    }
    const bytes: Uint8Array = file.bytes ?? new TextEncoder().encode(file.content);
    const picture: string | undefined = sniffImageType(bytes);
    if (picture !== undefined) {
      const text: string = Array.from(bytes, (byte: number): string => String.fromCharCode(byte)).join('');
      return { kind: AttachmentPreviewKind.Image, name: file.name, dataUrl: `data:${picture};base64,${btoa(text)}` };
    }
    if (file.content.startsWith('%PDF')) {
      return { kind: AttachmentPreviewKind.Pdf, name: file.name };
    }
    return file.contentType.startsWith('text/')
      ? { kind: AttachmentPreviewKind.Text, name: file.name, text: file.content }
      : { kind: AttachmentPreviewKind.None, name: file.name };
  }

  public async prepareAttachmentDrag(_request: AttachmentRequest): Promise<boolean> {
    return Promise.resolve(true);
  }

  public async dragAttachment(_request: AttachmentRequest): Promise<boolean> {
    return Promise.resolve(true);
  }

  private storageLimit: number = defaultDownloadLimitMegabytes;
  private readonly refusedListeners: Set<OutboxNoticeListener> = new Set<OutboxNoticeListener>();

  public async getStorage(): Promise<MailStorage> {
    return Promise.resolve({ usedBytes: 4_200_000, limitMegabytes: this.storageLimit });
  }

  public async setStorageLimit(request: StorageLimitRequest): Promise<boolean> {
    this.storageLimit = request.limitMegabytes;
    return Promise.resolve(true);
  }

  public async clearDownloads(): Promise<boolean> {
    return Promise.resolve(true);
  }

  public onOutboxRefused(listener: OutboxNoticeListener): Unsubscribe {
    this.refusedListeners.add(listener);
    return (): void => {
      this.refusedListeners.delete(listener);
    };
  }

  /**
   * Says a change made offline was refused, as the main process would.
   * @param text What the user is told.
   */
  public refuse(text: string): void {
    for (const listener of this.refusedListeners) {
      listener({ text });
    }
  }

  private readonly scheduledMail: Array<{ readonly id: number; readonly mail: OutgoingMail }> = [];
  private readonly snoozedMail: Array<SnoozedMail> = [];
  private nextScheduled: number = 1;

  public async getDefaultMailApp(): Promise<DefaultBrowserState> {
    return Promise.resolve({ isDefault: false, canChange: false });
  }

  public async makeDefaultMailApp(): Promise<DefaultBrowserState> {
    return Promise.resolve({ isDefault: false, canChange: false });
  }

  public async cancelHeld(_ref: HeldSendRef): Promise<boolean> {
    return Promise.resolve(true);
  }

  public async listScheduled(): Promise<ReadonlyArray<ScheduledMail>> {
    return Promise.resolve(
      this.scheduledMail.map((item: { readonly id: number; readonly mail: OutgoingMail }): ScheduledMail => ({
        id: `local:${String(item.id)}`,
        accountId: item.mail.accountId,
        subject: item.mail.subject,
        to: item.mail.to.map((recipient: { readonly address: string }): string => recipient.address).join(', '),
        sendAt: item.mail.sendAt ?? new Date().toISOString(),
        isHeldByOrbit: true,
      })),
    );
  }

  public async cancelScheduled(request: CancelScheduledRequest): Promise<UnsentDraft | null> {
    const index: number = this.scheduledMail.findIndex(
      (item: { readonly id: number }): boolean => `local:${String(item.id)}` === request.id,
    );
    const [item]: Array<{ readonly id: number; readonly mail: OutgoingMail }> = this.scheduledMail.splice(index, 1);
    if (item === undefined || !request.keepAsDraft) {
      return Promise.resolve(null);
    }
    return Promise.resolve({
      localId: localDraftIdSchema.parse(`local-${'0'.repeat(30)}${String(item.id).padStart(2, '0')}`),
      mail: { ...item.mail, sendAt: undefined },
      savedAt: new Date().toISOString(),
    });
  }

  public async snooze(request: SnoozeRequest): Promise<boolean> {
    const message: MailMessage | undefined = this.mailbox.message(request.messageId);
    const archive: MailFolderId | undefined = this.mailbox.folderFor(MailFolderRole.Archive);
    if (message === undefined || archive === undefined) {
      return Promise.reject(new Error('There is no such message.'));
    }
    this.mailbox.move(message.id, archive);
    this.snoozedMail.push({
      accountId: message.accountId,
      messageId: message.id,
      subject: message.subject,
      from: message.from.name,
      until: request.until,
    });
    return this.changed(true);
  }

  public async listSnoozed(): Promise<ReadonlyArray<SnoozedMail>> {
    return Promise.resolve([...this.snoozedMail]);
  }

  public async unsnooze(ref: MessageRef): Promise<boolean> {
    const inbox: MailFolderId | undefined = this.mailbox.folderFor(MailFolderRole.Inbox);
    const index: number = this.snoozedMail.findIndex((item: SnoozedMail): boolean => item.messageId === ref.messageId);
    if (index >= 0 && inbox !== undefined) {
      this.snoozedMail.splice(index, 1);
      this.mailbox.move(ref.messageId, inbox);
      this.mailbox.setRead(ref.messageId, false);
    }
    return this.changed(true);
  }

  public async cancelAttachment(_transfer: TransferRef): Promise<boolean> {
    return Promise.resolve(false);
  }

  public onAttachmentProgress(_listener: AttachmentProgressListener): Unsubscribe {
    return (): void => undefined;
  }

  public async allowSenderImages(request: SenderRequest): Promise<boolean> {
    this.trustedSenders.add(request.address.toLowerCase());
    return Promise.resolve(true);
  }

  public async refresh(): Promise<boolean> {
    return this.changed(true);
  }

  public async getUnreadCount(): Promise<number> {
    return Promise.resolve(this.unreadCount());
  }

  public async addInvitation(request: MessageRef): Promise<AddedInvitation> {
    this.handedOff.push(`invitation:${request.messageId}`);
    return Promise.resolve({ title: this.subjectOf(request), start: '', isNew: true, isCancelled: false });
  }

  public async answerInvitation(request: AnswerInvitationRequest): Promise<InvitationAnswer> {
    this.handedOff.push(`${request.response}:${request.messageId}`);
    const message: MailMessage | undefined = this.mailbox.message(request.messageId);
    return Promise.resolve({ title: this.subjectOf(request), repliedTo: message?.from.address });
  }

  public async createTodo(request: MessageRef): Promise<CopiedMessage> {
    this.handedOff.push(`todo:${request.messageId}`);
    return Promise.resolve({ title: this.subjectOf(request) });
  }

  public async saveToNotes(request: MessageRef): Promise<CopiedMessage> {
    this.handedOff.push(`note:${request.messageId}`);
    return Promise.resolve({ title: this.subjectOf(request) });
  }

  public onOpenRequested(listener: MessageRefListener): Unsubscribe {
    this.openListeners.add(listener);
    return (): void => {
      this.openListeners.delete(listener);
    };
  }

  /**
   * Asks to open a message, as clicking a new-mail notification does in the app.
   * @param ref The message.
   */
  public requestOpen(ref: MessageRef): void {
    for (const listener of this.openListeners) {
      listener(ref);
    }
  }

  /** Messages left in one click, for tests. */
  public readonly unsubscribed: Array<MailMessageId> = [];
  public readonly printed: Array<string> = [];

  public async unsubscribe(ref: MessageRef): Promise<boolean> {
    if (this.mailbox.message(ref.messageId)?.unsubscribe?.isOneClick !== true) {
      return Promise.reject(new Error('Not a one-click list.'));
    }
    this.unsubscribed.push(ref.messageId);
    return Promise.resolve(true);
  }

  public async getSource(ref: MessageRef): Promise<string> {
    const message: MailMessage | undefined = this.mailbox.message(ref.messageId);
    return Promise.resolve(message === undefined ? '' : `Subject: ${message.subject}\r\n\r\n${message.body.content}`);
  }

  public async print(request: PrintRequest): Promise<boolean> {
    this.printed.push(request.title);
    return Promise.resolve(true);
  }

  public async savePdf(request: PrintRequest): Promise<SavedAttachment> {
    this.printed.push(request.title);
    return Promise.resolve({ fileName: `${request.title}.pdf` });
  }

  public async getConversation(ref: MessageRef): Promise<ReadonlyArray<MailMessageSummary>> {
    const thread: MailMessage['threadId'] | undefined = this.mailbox.message(ref.messageId)?.threadId;
    const trash: MailFolderId | undefined = this.mailbox.folderFor(MailFolderRole.Trash);
    return Promise.resolve(
      this.mailbox
        .allMessages()
        .filter((message: MailMessageSummary): boolean => message.threadId === thread && message.folderId !== trash)
        .reverse(),
    );
  }

  public async getInlineImages(ref: MessageRef): Promise<ReadonlyArray<InlineImage>> {
    const message: MailMessage | undefined = this.mailbox.message(ref.messageId);
    const pictures: Array<InlineImage> = [];
    for (const attachment of message?.attachments ?? []) {
      const bytes: Uint8Array | undefined = this.mailbox.attachment(ref.messageId, attachment.id)?.bytes;
      const type: string | undefined = bytes === undefined ? undefined : sniffImageType(bytes);
      if (attachment.contentId !== undefined && bytes !== undefined && type !== undefined) {
        const text: string = Array.from(bytes, (byte: number): string => String.fromCharCode(byte)).join('');
        pictures.push({ contentId: attachment.contentId, dataUrl: `data:${type};base64,${btoa(text)}` });
      }
    }
    return Promise.resolve(pictures);
  }

  public async getNotificationSettings(): Promise<MailNotificationSettings> {
    return Promise.resolve(this.notificationSettings);
  }

  public async saveNotificationSettings(settings: MailNotificationSettings): Promise<boolean> {
    this.notificationSettings = settings;
    return Promise.resolve(true);
  }

  public onChanged(listener: MailChangeListener): Unsubscribe {
    this.listeners.add(listener);
    return (): void => {
      this.listeners.delete(listener);
    };
  }

  private subjectOf(request: MessageRef): string {
    return this.mailbox.message(request.messageId)?.subject ?? '';
  }

  private unreadCount(): number {
    return this.mailbox
      .folders()
      .filter((folder: MailFolder): boolean => folder.role === MailFolderRole.Inbox)
      .reduce((total: number, folder: MailFolder): number => total + folder.unreadCount, 0);
  }

  private targetOf(request: BulkMailRequest): MailFolderId | undefined {
    switch (request.action) {
      case BulkAction.Archive:
        return this.mailbox.folderFor(MailFolderRole.Archive);
      case BulkAction.Delete:
        return this.mailbox.folderFor(MailFolderRole.Trash);
      case BulkAction.Junk:
      case BulkAction.ReportPhishing:
        return this.mailbox.folderFor(MailFolderRole.Junk);
      case BulkAction.NotJunk:
        return this.mailbox.folderFor(MailFolderRole.Inbox);
      default:
        return request.folderId;
    }
  }

  private async changed(done: boolean): Promise<boolean> {
    for (const listener of this.listeners) {
      listener({ accountId: pretendAccount.id, unreadCount: this.unreadCount() });
    }
    return Promise.resolve(done);
  }
}
