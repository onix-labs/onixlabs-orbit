import { getDefaultMailAppContract } from '@shared/ipc/contracts/get-default-mail-app-contract';
import { makeDefaultMailAppContract } from '@shared/ipc/contracts/make-default-mail-app-contract';
import type { DefaultBrowserState } from '@shared/browser/default-browser-state';
import { cancelHeldMailContract } from '@shared/ipc/contracts/cancel-held-mail-contract';
import { listScheduledMailContract } from '@shared/ipc/contracts/list-scheduled-mail-contract';
import { cancelScheduledMailContract } from '@shared/ipc/contracts/cancel-scheduled-mail-contract';
import { snoozeMailContract } from '@shared/ipc/contracts/snooze-mail-contract';
import { listSnoozedMailContract } from '@shared/ipc/contracts/list-snoozed-mail-contract';
import { unsnoozeMailContract } from '@shared/ipc/contracts/unsnooze-mail-contract';
import type { HeldSendRef } from '@shared/mail/held-send-ref';
import type { ScheduledMail } from '@shared/mail/scheduled-mail';
import type { CancelScheduledRequest } from '@shared/mail/cancel-scheduled-request';
import type { SnoozeRequest } from '@shared/mail/snooze-request';
import type { SnoozedMail } from '@shared/mail/snoozed-mail';
import { getMailStorageContract } from '@shared/ipc/contracts/get-mail-storage-contract';
import { setMailStorageLimitContract } from '@shared/ipc/contracts/set-mail-storage-limit-contract';
import { clearMailDownloadsContract } from '@shared/ipc/contracts/clear-mail-downloads-contract';
import { mailOutboxRefusedContract } from '@shared/ipc/contracts/mail-outbox-refused-contract';
import type { MailStorage } from '@shared/mail/mail-storage';
import type { StorageLimitRequest } from '@shared/mail/storage-limit-request';
import type { OutboxNotice } from '@shared/mail/outbox-notice';
import type { OutboxNoticeListener } from '@shared/mail/outbox-notice-listener';
import { previewMailAttachmentContract } from '@shared/ipc/contracts/preview-mail-attachment-contract';
import { prepareMailAttachmentDragContract } from '@shared/ipc/contracts/prepare-mail-attachment-drag-contract';
import { dragMailAttachmentContract } from '@shared/ipc/contracts/drag-mail-attachment-contract';
import type { AttachmentPreview } from '@shared/mail/attachment-preview';
import { saveAllMailAttachmentsContract } from '@shared/ipc/contracts/save-all-mail-attachments-contract';
import { saveMailAttachmentAsContract } from '@shared/ipc/contracts/save-mail-attachment-as-contract';
import { openMailAttachmentContract } from '@shared/ipc/contracts/open-mail-attachment-contract';
import { cancelMailAttachmentContract } from '@shared/ipc/contracts/cancel-mail-attachment-contract';
import { mailAttachmentProgressContract } from '@shared/ipc/contracts/mail-attachment-progress-contract';
import type { SavedAttachments } from '@shared/mail/saved-attachments';
import type { SaveAsResult } from '@shared/mail/save-as-result';
import type { OpenAttachmentRequest } from '@shared/mail/open-attachment-request';
import type { OpenAttachmentResult } from '@shared/mail/open-attachment-result';
import type { TransferRef } from '@shared/mail/transfer-ref';
import type { AttachmentProgress } from '@shared/mail/attachment-progress';
import type { AttachmentProgressListener } from '@shared/mail/attachment-progress-listener';
import { addMailInvitationContract } from '@shared/ipc/contracts/add-mail-invitation-contract';
import { answerMailInvitationContract } from '@shared/ipc/contracts/answer-mail-invitation-contract';
import { createTodoFromMailContract } from '@shared/ipc/contracts/create-todo-from-mail-contract';
import { saveMailToNotesContract } from '@shared/ipc/contracts/save-mail-to-notes-contract';
import { allowSenderImagesContract } from '@shared/ipc/contracts/allow-sender-images-contract';
import { archiveMailMessageContract } from '@shared/ipc/contracts/archive-mail-message-contract';
import { deleteMailMessageContract } from '@shared/ipc/contracts/delete-mail-message-contract';
import { flagMailMessageContract } from '@shared/ipc/contracts/flag-mail-message-contract';
import { getMailMessageContract } from '@shared/ipc/contracts/get-mail-message-contract';
import { getMailUnreadCountContract } from '@shared/ipc/contracts/get-mail-unread-count-contract';
import { listMailFoldersContract } from '@shared/ipc/contracts/list-mail-folders-contract';
import { listMailMessagesContract } from '@shared/ipc/contracts/list-mail-messages-contract';
import { mailChangedContract } from '@shared/ipc/contracts/mail-changed-contract';
import { mailOpenRequestedContract } from '@shared/ipc/contracts/mail-open-requested-contract';
import { getMailInlineImagesContract } from '@shared/ipc/contracts/get-mail-inline-images-contract';
import { getMailConversationContract } from '@shared/ipc/contracts/get-mail-conversation-contract';
import { unsubscribeMailContract } from '@shared/ipc/contracts/unsubscribe-mail-contract';
import { getMailSourceContract } from '@shared/ipc/contracts/get-mail-source-contract';
import { printMailContract } from '@shared/ipc/contracts/print-mail-contract';
import { saveMailPdfContract } from '@shared/ipc/contracts/save-mail-pdf-contract';
import type { PrintRequest } from '@shared/mail/print-request';
import type { InlineImage } from '@shared/mail/inline-image';
import { getMailNotificationSettingsContract } from '@shared/ipc/contracts/get-mail-notification-settings-contract';
import { saveMailNotificationSettingsContract } from '@shared/ipc/contracts/save-mail-notification-settings-contract';
import type { MailNotificationSettings } from '@shared/mail/mail-notification-settings';
import type { MessageRefListener } from '@shared/mail/message-ref-listener';
import { markMailReadContract } from '@shared/ipc/contracts/mark-mail-read-contract';
import { moveMailMessageContract } from '@shared/ipc/contracts/move-mail-message-contract';
import { refreshMailContract } from '@shared/ipc/contracts/refresh-mail-contract';
import { saveMailAttachmentContract } from '@shared/ipc/contracts/save-mail-attachment-contract';
import { saveMailDraftContract } from '@shared/ipc/contracts/save-mail-draft-contract';
import { searchMailContract } from '@shared/ipc/contracts/search-mail-contract';
import { searchMailServerContract } from '@shared/ipc/contracts/search-mail-server-contract';
import { applyToMailContract } from '@shared/ipc/contracts/apply-to-mail-contract';
import { applyToMailFolderContract } from '@shared/ipc/contracts/apply-to-mail-folder-contract';
import { createMailFolderContract } from '@shared/ipc/contracts/create-mail-folder-contract';
import { deleteMailFolderContract } from '@shared/ipc/contracts/delete-mail-folder-contract';
import { moveMailFolderContract } from '@shared/ipc/contracts/move-mail-folder-contract';
import { renameMailFolderContract } from '@shared/ipc/contracts/rename-mail-folder-contract';
import type { CreateFolderRequest } from '@shared/mail/create-folder-request';
import type { MailFolderRef } from '@shared/mail/mail-folder-ref';
import type { MoveFolderRequest } from '@shared/mail/move-folder-request';
import type { RenameFolderRequest } from '@shared/mail/rename-folder-request';
import type { FolderActionRequest } from '@shared/mail/folder-action-request';
import type { FolderActionResult } from '@shared/mail/folder-action-result';
import { sendMailContract } from '@shared/ipc/contracts/send-mail-contract';
import { setMailLabelContract } from '@shared/ipc/contracts/set-mail-label-contract';
import { stageMailAttachmentContract } from '@shared/ipc/contracts/stage-mail-attachment-contract';
import { discardMailAttachmentContract } from '@shared/ipc/contracts/discard-mail-attachment-contract';
import { listMailSignaturesContract } from '@shared/ipc/contracts/list-mail-signatures-contract';
import { saveMailSignatureContract } from '@shared/ipc/contracts/save-mail-signature-contract';
import { getComposeSettingsContract } from '@shared/ipc/contracts/get-compose-settings-contract';
import { autosaveMailDraftContract } from '@shared/ipc/contracts/autosave-mail-draft-contract';
import { discardMailDraftContract } from '@shared/ipc/contracts/discard-mail-draft-contract';
import { listUnsentMailContract } from '@shared/ipc/contracts/list-unsent-mail-contract';
import { loadOlderMailContract } from '@shared/ipc/contracts/load-older-mail-contract';
import { saveComposeSettingsContract } from '@shared/ipc/contracts/save-compose-settings-contract';
import { suggestMailAddressesContract } from '@shared/ipc/contracts/suggest-mail-addresses-contract';
import type { MailApi } from '@shared/ipc/mail-api';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';
import type { AddedInvitation } from '@shared/mail/added-invitation';
import type { AnswerInvitationRequest } from '@shared/mail/answer-invitation-request';
import type { AttachmentRequest } from '@shared/mail/attachment-request';
import type { ComposeSettings } from '@shared/mail/compose-settings';
import type { BulkMailRequest } from '@shared/mail/bulk-mail-request';
import type { BulkMailResult } from '@shared/mail/bulk-mail-result';
import type { CopiedMessage } from '@shared/mail/copied-message';
import type { DraftRef } from '@shared/mail/draft-ref';
import type { DraftSaveRequest } from '@shared/mail/draft-save-request';
import type { DraftSaveResult } from '@shared/mail/draft-save-result';
import type { UnsentDraft } from '@shared/mail/unsent-draft';
import type { InvitationAnswer } from '@shared/mail/invitation-answer';
import type { FlagMessageRequest } from '@shared/mail/flag-message-request';
import type { ListMessagesRequest } from '@shared/mail/list-messages-request';
import type { LoadOlderRequest } from '@shared/mail/load-older-request';
import type { LoadOlderResult } from '@shared/mail/load-older-result';
import type { MailAddress } from '@shared/mail/mail-address';
import type { MailChange } from '@shared/mail/mail-change';
import type { MailChangeListener } from '@shared/mail/mail-change-listener';
import type { MailFolder } from '@shared/mail/mail-folder';
import type { MailMessage } from '@shared/mail/mail-message';
import type { MailMessageId } from '@shared/mail/mail-message-id';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import type { MailSendResult } from '@shared/mail/mail-send-result';
import type { MailSignature } from '@shared/mail/mail-signature';
import type { MarkReadRequest } from '@shared/mail/mark-read-request';
import type { MessageRef } from '@shared/mail/message-ref';
import type { MoveMessageRequest } from '@shared/mail/move-message-request';
import type { OutgoingMail } from '@shared/mail/outgoing-mail';
import type { SavedAttachment } from '@shared/mail/saved-attachment';
import type { SearchMailRequest } from '@shared/mail/search-mail-request';
import type { ServerSearchResult } from '@shared/mail/server-search-result';
import type { SenderRequest } from '@shared/mail/sender-request';
import type { SetLabelRequest } from '@shared/mail/set-label-request';
import type { SuggestAddressesRequest } from '@shared/mail/suggest-addresses-request';
import type { StageAttachmentRequest } from '@shared/mail/stage-attachment-request';
import type { StagedAttachment } from '@shared/mail/staged-attachment';
import type { StagedAttachmentRef } from '@shared/mail/staged-attachment-ref';

import { createInvoker } from './create-invoker';
import { createMailboxSettingsApi } from './create-mailbox-settings-api';
import { createSubscriber } from './create-subscriber';
import type { Invoker } from './invoker';
import type { IpcRendererPort } from './ipc-renderer-port';
import type { Subscriber } from './subscriber';

/**
 * Builds the mail part of `window.orbit`.
 * @param port The channel to the main process.
 * @returns Returns the API.
 */
export function createMailApi(port: IpcRendererPort): MailApi {
  const listFolders: Invoker<undefined, ReadonlyArray<MailFolder>> = createInvoker(port, listMailFoldersContract);
  const listMessages: Invoker<ListMessagesRequest, ReadonlyArray<MailMessageSummary>> = createInvoker(
    port,
    listMailMessagesContract,
  );
  const search: Invoker<SearchMailRequest, ReadonlyArray<MailMessageSummary>> = createInvoker(port, searchMailContract);
  const searchServer: Invoker<SearchMailRequest, ServerSearchResult> = createInvoker(port, searchMailServerContract);
  const getMessage: Invoker<MessageRef, MailMessage> = createInvoker(port, getMailMessageContract);
  const markRead: Invoker<MarkReadRequest, boolean> = createInvoker(port, markMailReadContract);
  const flag: Invoker<FlagMessageRequest, boolean> = createInvoker(port, flagMailMessageContract);
  const move: Invoker<MoveMessageRequest, MailMessageId> = createInvoker(port, moveMailMessageContract);
  const setLabel: Invoker<SetLabelRequest, boolean> = createInvoker(port, setMailLabelContract);
  const stageAttachment: Invoker<StageAttachmentRequest, StagedAttachment> = createInvoker(
    port,
    stageMailAttachmentContract,
  );
  const discardAttachment: Invoker<StagedAttachmentRef, boolean> = createInvoker(port, discardMailAttachmentContract);
  const listSignatures: Invoker<undefined, ReadonlyArray<MailSignature>> = createInvoker(
    port,
    listMailSignaturesContract,
  );
  const saveSignature: Invoker<MailSignature, boolean> = createInvoker(port, saveMailSignatureContract);
  const getComposeSettings: Invoker<undefined, ComposeSettings> = createInvoker(port, getComposeSettingsContract);
  const autosaveDraft: Invoker<DraftSaveRequest, DraftSaveResult> = createInvoker(port, autosaveMailDraftContract);
  const discardDraft: Invoker<DraftRef, boolean> = createInvoker(port, discardMailDraftContract);
  const listUnsent: Invoker<undefined, ReadonlyArray<UnsentDraft>> = createInvoker(port, listUnsentMailContract);
  const loadOlder: Invoker<LoadOlderRequest, LoadOlderResult> = createInvoker(port, loadOlderMailContract);
  const saveComposeSettings: Invoker<ComposeSettings, boolean> = createInvoker(port, saveComposeSettingsContract);
  const suggestAddresses: Invoker<SuggestAddressesRequest, ReadonlyArray<MailAddress>> = createInvoker(
    port,
    suggestMailAddressesContract,
  );
  const archive: Invoker<MessageRef, MailMessageId> = createInvoker(port, archiveMailMessageContract);
  const remove: Invoker<MessageRef, boolean> = createInvoker(port, deleteMailMessageContract);
  const applyToMany: Invoker<BulkMailRequest, BulkMailResult> = createInvoker(port, applyToMailContract);
  const createFolder: Invoker<CreateFolderRequest, boolean> = createInvoker(port, createMailFolderContract);
  const renameFolder: Invoker<RenameFolderRequest, boolean> = createInvoker(port, renameMailFolderContract);
  const moveFolder: Invoker<MoveFolderRequest, boolean> = createInvoker(port, moveMailFolderContract);
  const deleteFolder: Invoker<MailFolderRef, boolean> = createInvoker(port, deleteMailFolderContract);
  const applyToFolder: Invoker<FolderActionRequest, FolderActionResult> = createInvoker(
    port,
    applyToMailFolderContract,
  );
  const send: Invoker<OutgoingMail, MailSendResult> = createInvoker(port, sendMailContract);
  const saveDraft: Invoker<OutgoingMail, MailMessageId> = createInvoker(port, saveMailDraftContract);
  const saveAttachment: Invoker<AttachmentRequest, SavedAttachment> = createInvoker(port, saveMailAttachmentContract);
  const allowSenderImages: Invoker<SenderRequest, boolean> = createInvoker(port, allowSenderImagesContract);
  const refresh: Invoker<undefined, boolean> = createInvoker(port, refreshMailContract);
  const getUnreadCount: Invoker<undefined, number> = createInvoker(port, getMailUnreadCountContract);
  const addInvitation: Invoker<MessageRef, AddedInvitation> = createInvoker(port, addMailInvitationContract);
  const answerInvitation: Invoker<AnswerInvitationRequest, InvitationAnswer> = createInvoker(
    port,
    answerMailInvitationContract,
  );
  const createTodo: Invoker<MessageRef, CopiedMessage> = createInvoker(port, createTodoFromMailContract);
  const saveToNotes: Invoker<MessageRef, CopiedMessage> = createInvoker(port, saveMailToNotesContract);
  const onChanged: Subscriber<MailChange> = createSubscriber(port, mailChangedContract);
  const onOpenRequested: Subscriber<MessageRef> = createSubscriber(port, mailOpenRequestedContract);
  const unsubscribe: Invoker<MessageRef, boolean> = createInvoker(port, unsubscribeMailContract);
  const getSource: Invoker<MessageRef, string> = createInvoker(port, getMailSourceContract);
  const saveAllAttachments: Invoker<MessageRef, SavedAttachments> = createInvoker(port, saveAllMailAttachmentsContract);
  const saveAttachmentAs: Invoker<AttachmentRequest, SaveAsResult> = createInvoker(port, saveMailAttachmentAsContract);
  const openAttachment: Invoker<OpenAttachmentRequest, OpenAttachmentResult> = createInvoker(
    port,
    openMailAttachmentContract,
  );
  const cancelAttachment: Invoker<TransferRef, boolean> = createInvoker(port, cancelMailAttachmentContract);
  const previewAttachment: Invoker<AttachmentRequest, AttachmentPreview> = createInvoker(
    port,
    previewMailAttachmentContract,
  );
  const prepareAttachmentDrag: Invoker<AttachmentRequest, boolean> = createInvoker(
    port,
    prepareMailAttachmentDragContract,
  );
  const dragAttachment: Invoker<AttachmentRequest, boolean> = createInvoker(port, dragMailAttachmentContract);
  const getStorage: Invoker<undefined, MailStorage> = createInvoker(port, getMailStorageContract);
  const setStorageLimit: Invoker<StorageLimitRequest, boolean> = createInvoker(port, setMailStorageLimitContract);
  const clearDownloads: Invoker<undefined, boolean> = createInvoker(port, clearMailDownloadsContract);
  const onOutboxRefused: Subscriber<OutboxNotice> = createSubscriber(port, mailOutboxRefusedContract);
  const cancelHeld: Invoker<HeldSendRef, boolean> = createInvoker(port, cancelHeldMailContract);
  const listScheduled: Invoker<undefined, ReadonlyArray<ScheduledMail>> = createInvoker(
    port,
    listScheduledMailContract,
  );
  const cancelScheduled: Invoker<CancelScheduledRequest, UnsentDraft | null> = createInvoker(
    port,
    cancelScheduledMailContract,
  );
  const snooze: Invoker<SnoozeRequest, boolean> = createInvoker(port, snoozeMailContract);
  const listSnoozed: Invoker<undefined, ReadonlyArray<SnoozedMail>> = createInvoker(port, listSnoozedMailContract);
  const unsnooze: Invoker<MessageRef, boolean> = createInvoker(port, unsnoozeMailContract);
  const getDefaultMailApp: Invoker<undefined, DefaultBrowserState> = createInvoker(port, getDefaultMailAppContract);
  const makeDefaultMailApp: Invoker<undefined, DefaultBrowserState> = createInvoker(port, makeDefaultMailAppContract);
  const onAttachmentProgress: Subscriber<AttachmentProgress> = createSubscriber(port, mailAttachmentProgressContract);
  const print: Invoker<PrintRequest, boolean> = createInvoker(port, printMailContract);
  const savePdf: Invoker<PrintRequest, SavedAttachment> = createInvoker(port, saveMailPdfContract);
  const getConversation: Invoker<MessageRef, ReadonlyArray<MailMessageSummary>> = createInvoker(
    port,
    getMailConversationContract,
  );
  const getInlineImages: Invoker<MessageRef, ReadonlyArray<InlineImage>> = createInvoker(
    port,
    getMailInlineImagesContract,
  );
  const getNotificationSettings: Invoker<undefined, MailNotificationSettings> = createInvoker(
    port,
    getMailNotificationSettingsContract,
  );
  const saveNotificationSettings: Invoker<MailNotificationSettings, boolean> = createInvoker(
    port,
    saveMailNotificationSettingsContract,
  );
  return {
    listFolders: async (): Promise<ReadonlyArray<MailFolder>> => listFolders(undefined),
    listMessages: async (request: ListMessagesRequest): Promise<ReadonlyArray<MailMessageSummary>> =>
      listMessages(request),
    search: async (request: SearchMailRequest): Promise<ReadonlyArray<MailMessageSummary>> => search(request),
    searchServer: async (request: SearchMailRequest): Promise<ServerSearchResult> => searchServer(request),
    getMessage: async (request: MessageRef): Promise<MailMessage> => getMessage(request),
    markRead: async (request: MarkReadRequest): Promise<boolean> => markRead(request),
    flag: async (request: FlagMessageRequest): Promise<boolean> => flag(request),
    move: async (request: MoveMessageRequest): Promise<MailMessageId> => move(request),
    archive: async (request: MessageRef): Promise<MailMessageId> => archive(request),
    setLabel: async (request: SetLabelRequest): Promise<boolean> => setLabel(request),
    stageAttachment: async (request: StageAttachmentRequest): Promise<StagedAttachment> => stageAttachment(request),
    discardAttachment: async (request: StagedAttachmentRef): Promise<boolean> => discardAttachment(request),
    listSignatures: async (): Promise<ReadonlyArray<MailSignature>> => listSignatures(undefined),
    saveSignature: async (signature: MailSignature): Promise<boolean> => saveSignature(signature),
    getComposeSettings: async (): Promise<ComposeSettings> => getComposeSettings(undefined),
    autosaveDraft: async (request: DraftSaveRequest): Promise<DraftSaveResult> => autosaveDraft(request),
    discardDraft: async (draft: DraftRef): Promise<boolean> => discardDraft(draft),
    listUnsent: async (): Promise<ReadonlyArray<UnsentDraft>> => listUnsent(undefined),
    loadOlder: async (request: LoadOlderRequest): Promise<LoadOlderResult> => loadOlder(request),
    saveComposeSettings: async (settings: ComposeSettings): Promise<boolean> => saveComposeSettings(settings),
    suggestAddresses: async (request: SuggestAddressesRequest): Promise<ReadonlyArray<MailAddress>> =>
      suggestAddresses(request),
    delete: async (request: MessageRef): Promise<boolean> => remove(request),
    applyToMany: async (request: BulkMailRequest): Promise<BulkMailResult> => applyToMany(request),
    applyToFolder: async (request: FolderActionRequest): Promise<FolderActionResult> => applyToFolder(request),
    createFolder: async (request: CreateFolderRequest): Promise<boolean> => createFolder(request),
    renameFolder: async (request: RenameFolderRequest): Promise<boolean> => renameFolder(request),
    moveFolder: async (request: MoveFolderRequest): Promise<boolean> => moveFolder(request),
    deleteFolder: async (folder: MailFolderRef): Promise<boolean> => deleteFolder(folder),
    send: async (mail: OutgoingMail): Promise<MailSendResult> => send(mail),
    saveDraft: async (mail: OutgoingMail): Promise<MailMessageId> => saveDraft(mail),
    saveAttachment: async (request: AttachmentRequest): Promise<SavedAttachment> => saveAttachment(request),
    allowSenderImages: async (request: SenderRequest): Promise<boolean> => allowSenderImages(request),
    refresh: async (): Promise<boolean> => refresh(undefined),
    getUnreadCount: async (): Promise<number> => getUnreadCount(undefined),
    addInvitation: async (request: MessageRef): Promise<AddedInvitation> => addInvitation(request),
    answerInvitation: async (request: AnswerInvitationRequest): Promise<InvitationAnswer> => answerInvitation(request),
    createTodo: async (request: MessageRef): Promise<CopiedMessage> => createTodo(request),
    saveToNotes: async (request: MessageRef): Promise<CopiedMessage> => saveToNotes(request),
    onChanged: (listener: MailChangeListener): Unsubscribe => onChanged(listener),
    onOpenRequested: (listener: MessageRefListener): Unsubscribe => onOpenRequested(listener),
    getInlineImages: async (ref: MessageRef): Promise<ReadonlyArray<InlineImage>> => getInlineImages(ref),
    getConversation: async (ref: MessageRef): Promise<ReadonlyArray<MailMessageSummary>> => getConversation(ref),
    unsubscribe: async (ref: MessageRef): Promise<boolean> => unsubscribe(ref),
    getSource: async (ref: MessageRef): Promise<string> => getSource(ref),
    saveAllAttachments: async (ref: MessageRef): Promise<SavedAttachments> => saveAllAttachments(ref),
    saveAttachmentAs: async (request: AttachmentRequest): Promise<SaveAsResult> => saveAttachmentAs(request),
    openAttachment: async (request: OpenAttachmentRequest): Promise<OpenAttachmentResult> => openAttachment(request),
    cancelAttachment: async (transfer: TransferRef): Promise<boolean> => cancelAttachment(transfer),
    previewAttachment: async (request: AttachmentRequest): Promise<AttachmentPreview> => previewAttachment(request),
    prepareAttachmentDrag: async (request: AttachmentRequest): Promise<boolean> => prepareAttachmentDrag(request),
    dragAttachment: async (request: AttachmentRequest): Promise<boolean> => dragAttachment(request),
    getStorage: async (): Promise<MailStorage> => getStorage(undefined),
    setStorageLimit: async (request: StorageLimitRequest): Promise<boolean> => setStorageLimit(request),
    clearDownloads: async (): Promise<boolean> => clearDownloads(undefined),
    onOutboxRefused: (listener: OutboxNoticeListener): Unsubscribe => onOutboxRefused(listener),
    cancelHeld: async (ref: HeldSendRef): Promise<boolean> => cancelHeld(ref),
    listScheduled: async (): Promise<ReadonlyArray<ScheduledMail>> => listScheduled(undefined),
    cancelScheduled: async (request: CancelScheduledRequest): Promise<UnsentDraft | null> => cancelScheduled(request),
    snooze: async (request: SnoozeRequest): Promise<boolean> => snooze(request),
    listSnoozed: async (): Promise<ReadonlyArray<SnoozedMail>> => listSnoozed(undefined),
    unsnooze: async (ref: MessageRef): Promise<boolean> => unsnooze(ref),
    getDefaultMailApp: async (): Promise<DefaultBrowserState> => getDefaultMailApp(undefined),
    makeDefaultMailApp: async (): Promise<DefaultBrowserState> => makeDefaultMailApp(undefined),
    onAttachmentProgress: (listener: AttachmentProgressListener): Unsubscribe => onAttachmentProgress(listener),
    print: async (request: PrintRequest): Promise<boolean> => print(request),
    savePdf: async (request: PrintRequest): Promise<SavedAttachment> => savePdf(request),
    getNotificationSettings: async (): Promise<MailNotificationSettings> => getNotificationSettings(undefined),
    saveNotificationSettings: async (settings: MailNotificationSettings): Promise<boolean> =>
      saveNotificationSettings(settings),
    mailboxSettings: createMailboxSettingsApi(port),
  };
}
