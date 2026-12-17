import type { DefaultBrowserState } from '../browser/default-browser-state';
import type { MailboxSettingsApi } from './mailbox-settings-api';
import type { HeldSendRef } from '../mail/held-send-ref';
import type { ScheduledMail } from '../mail/scheduled-mail';
import type { CancelScheduledRequest } from '../mail/cancel-scheduled-request';
import type { SnoozeRequest } from '../mail/snooze-request';
import type { SnoozedMail } from '../mail/snoozed-mail';
import type { MailStorage } from '../mail/mail-storage';
import type { StorageLimitRequest } from '../mail/storage-limit-request';
import type { OutboxNoticeListener } from '../mail/outbox-notice-listener';
import type { AttachmentPreview } from '../mail/attachment-preview';
import type { SavedAttachments } from '../mail/saved-attachments';
import type { SaveAsResult } from '../mail/save-as-result';
import type { OpenAttachmentRequest } from '../mail/open-attachment-request';
import type { OpenAttachmentResult } from '../mail/open-attachment-result';
import type { TransferRef } from '../mail/transfer-ref';
import type { AttachmentProgressListener } from '../mail/attachment-progress-listener';
import type { PrintRequest } from '../mail/print-request';
import type { InlineImage } from '../mail/inline-image';
import type { MailNotificationSettings } from '../mail/mail-notification-settings';
import type { MessageRefListener } from '../mail/message-ref-listener';
import type { FolderActionRequest } from '../mail/folder-action-request';
import type { CreateFolderRequest } from '../mail/create-folder-request';
import type { MailFolderRef } from '../mail/mail-folder-ref';
import type { RenameFolderRequest } from '../mail/rename-folder-request';
import type { MoveFolderRequest } from '../mail/move-folder-request';
import type { FolderActionResult } from '../mail/folder-action-result';
import type { AddedInvitation } from '../mail/added-invitation';
import type { AnswerInvitationRequest } from '../mail/answer-invitation-request';
import type { AttachmentRequest } from '../mail/attachment-request';
import type { ComposeSettings } from '../mail/compose-settings';
import type { BulkMailRequest } from '../mail/bulk-mail-request';
import type { BulkMailResult } from '../mail/bulk-mail-result';
import type { CopiedMessage } from '../mail/copied-message';
import type { DraftRef } from '../mail/draft-ref';
import type { DraftSaveRequest } from '../mail/draft-save-request';
import type { DraftSaveResult } from '../mail/draft-save-result';
import type { UnsentDraft } from '../mail/unsent-draft';
import type { InvitationAnswer } from '../mail/invitation-answer';
import type { FlagMessageRequest } from '../mail/flag-message-request';
import type { ListMessagesRequest } from '../mail/list-messages-request';
import type { LoadOlderRequest } from '../mail/load-older-request';
import type { LoadOlderResult } from '../mail/load-older-result';
import type { MailAddress } from '../mail/mail-address';
import type { MailChangeListener } from '../mail/mail-change-listener';
import type { MailFolder } from '../mail/mail-folder';
import type { MailMessage } from '../mail/mail-message';
import type { MailMessageId } from '../mail/mail-message-id';
import type { MailMessageSummary } from '../mail/mail-message-summary';
import type { MailSignature } from '../mail/mail-signature';
import type { MailSendResult } from '../mail/mail-send-result';
import type { MarkReadRequest } from '../mail/mark-read-request';
import type { MessageRef } from '../mail/message-ref';
import type { MoveMessageRequest } from '../mail/move-message-request';
import type { OutgoingMail } from '../mail/outgoing-mail';
import type { SavedAttachment } from '../mail/saved-attachment';
import type { SearchMailRequest } from '../mail/search-mail-request';
import type { ServerSearchResult } from '../mail/server-search-result';
import type { SenderRequest } from '../mail/sender-request';
import type { SetLabelRequest } from '../mail/set-label-request';
import type { SuggestAddressesRequest } from '../mail/suggest-addresses-request';
import type { StageAttachmentRequest } from '../mail/stage-attachment-request';
import type { StagedAttachment } from '../mail/staged-attachment';
import type { StagedAttachmentRef } from '../mail/staged-attachment-ref';
import type { Unsubscribe } from './unsubscribe';

/**
 * Mail across every connected account. Message bodies are untrusted: the window sanitises HTML and
 * shows it in a sandboxed frame.
 */
export interface MailApi {
  listFolders(): Promise<ReadonlyArray<MailFolder>>;
  listMessages(request: ListMessagesRequest): Promise<ReadonlyArray<MailMessageSummary>>;
  search(request: SearchMailRequest): Promise<ReadonlyArray<MailMessageSummary>>;
  /** Searches the accounts themselves, for mail older than what is kept here. */
  searchServer(request: SearchMailRequest): Promise<ServerSearchResult>;
  getMessage(request: MessageRef): Promise<MailMessage>;
  markRead(request: MarkReadRequest): Promise<boolean>;
  flag(request: FlagMessageRequest): Promise<boolean>;
  move(request: MoveMessageRequest): Promise<MailMessageId>;
  /** Puts a label on a message or takes it off (Gmail). */
  setLabel(request: SetLabelRequest): Promise<boolean>;
  /** Keeps a file the user added to a message until it is sent; answers its id. */
  stageAttachment(request: StageAttachmentRequest): Promise<StagedAttachment>;
  discardAttachment(request: StagedAttachmentRef): Promise<boolean>;
  listSignatures(): Promise<ReadonlyArray<MailSignature>>;
  /** People the user has written to or heard from, for what they typed in an address field. */
  suggestAddresses(request: SuggestAddressesRequest): Promise<ReadonlyArray<MailAddress>>;
  saveSignature(signature: MailSignature): Promise<boolean>;
  getComposeSettings(): Promise<ComposeSettings>;
  /** Saves a message being written, here and then in the account. */
  autosaveDraft(request: DraftSaveRequest): Promise<DraftSaveResult>;
  discardDraft(draft: DraftRef): Promise<boolean>;
  listUnsent(): Promise<ReadonlyArray<UnsentDraft>>;
  /** Fetches a page of older mail into the copy kept here. */
  loadOlder(request: LoadOlderRequest): Promise<LoadOlderResult>;
  saveComposeSettings(settings: ComposeSettings): Promise<boolean>;
  archive(request: MessageRef): Promise<MailMessageId>;
  delete(request: MessageRef): Promise<boolean>;
  /** Does one thing to many messages of an account, in batches. */
  applyToMany(request: BulkMailRequest): Promise<BulkMailResult>;
  /** Marks a whole folder read, or empties Deleted Items or Junk. */
  applyToFolder(request: FolderActionRequest): Promise<FolderActionResult>;
  createFolder(request: CreateFolderRequest): Promise<boolean>;
  renameFolder(request: RenameFolderRequest): Promise<boolean>;
  moveFolder(request: MoveFolderRequest): Promise<boolean>;
  /** Deletes one of the user's own folders, with the folders inside it. */
  deleteFolder(folder: MailFolderRef): Promise<boolean>;
  /** Sends a message; a failed send answers why rather than throwing. */
  send(mail: OutgoingMail): Promise<MailSendResult>;
  saveDraft(mail: OutgoingMail): Promise<MailMessageId>;
  saveAttachment(request: AttachmentRequest): Promise<SavedAttachment>;
  allowSenderImages(request: SenderRequest): Promise<boolean>;
  refresh(): Promise<boolean>;
  getUnreadCount(): Promise<number>;
  /** Adds the attached invitation to the calendar, without answering it. */
  addInvitation(request: MessageRef): Promise<AddedInvitation>;
  /** Answers the attached invitation; this tells the organiser. */
  answerInvitation(request: AnswerInvitationRequest): Promise<InvitationAnswer>;
  createTodo(request: MessageRef): Promise<CopiedMessage>;
  saveToNotes(request: MessageRef): Promise<CopiedMessage>;
  onChanged(listener: MailChangeListener): Unsubscribe;
  /** A message to open, as when the user clicked a new-mail notification. */
  onOpenRequested(listener: MessageRefListener): Unsubscribe;
  getNotificationSettings(): Promise<MailNotificationSettings>;
  /** The pictures a message carries and shows in place. */
  getInlineImages(ref: MessageRef): Promise<ReadonlyArray<InlineImage>>;
  /** The whole conversation a message is part of, oldest first. */
  getConversation(ref: MessageRef): Promise<ReadonlyArray<MailMessageSummary>>;
  /** Leaves the list a message came from in one click. */
  unsubscribe(ref: MessageRef): Promise<boolean>;
  getSource(ref: MessageRef): Promise<string>;
  print(request: PrintRequest): Promise<boolean>;
  savePdf(request: PrintRequest): Promise<SavedAttachment>;
  saveAllAttachments(ref: MessageRef): Promise<SavedAttachments>;
  saveAttachmentAs(request: AttachmentRequest): Promise<SaveAsResult>;
  openAttachment(request: OpenAttachmentRequest): Promise<OpenAttachmentResult>;
  cancelAttachment(transfer: TransferRef): Promise<boolean>;
  previewAttachment(request: AttachmentRequest): Promise<AttachmentPreview>;
  /** Fetches an attachment pressed on, ready to drag out. */
  prepareAttachmentDrag(request: AttachmentRequest): Promise<boolean>;
  dragAttachment(request: AttachmentRequest): Promise<boolean>;
  getStorage(): Promise<MailStorage>;
  setStorageLimit(request: StorageLimitRequest): Promise<boolean>;
  clearDownloads(): Promise<boolean>;
  /** Takes back a message held for Undo; `false` when it already went. */
  cancelHeld(ref: HeldSendRef): Promise<boolean>;
  listScheduled(): Promise<ReadonlyArray<ScheduledMail>>;
  cancelScheduled(request: CancelScheduledRequest): Promise<UnsentDraft | null>;
  snooze(request: SnoozeRequest): Promise<boolean>;
  listSnoozed(): Promise<ReadonlyArray<SnoozedMail>>;
  unsnooze(ref: MessageRef): Promise<boolean>;
  /** Whether Orbit is the Mac's mail app. */
  getDefaultMailApp(): Promise<DefaultBrowserState>;
  makeDefaultMailApp(): Promise<DefaultBrowserState>;
  /** A change made offline couldn't be made, and was put back. */
  onOutboxRefused(listener: OutboxNoticeListener): Unsubscribe;
  /** How far attachments this window asked for have got. */
  onAttachmentProgress(listener: AttachmentProgressListener): Unsubscribe;
  saveNotificationSettings(settings: MailNotificationSettings): Promise<boolean>;
  /** Out-of-office replies, rules and blocked senders, kept by each account's service. */
  readonly mailboxSettings: MailboxSettingsApi;
}
