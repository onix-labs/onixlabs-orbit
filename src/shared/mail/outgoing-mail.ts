import type { AccountId } from '../accounts/account-id';
import type { ComposeMode } from './compose-mode';
import type { MailAddress } from './mail-address';
import type { LocalDraftId } from './local-draft-id';
import type { MailAttachmentId } from './mail-attachment-id';
import type { MailMessageId } from './mail-message-id';
import type { StagedAttachmentId } from './staged-attachment-id';

/**
 * A message the user wrote, to send or keep as a draft. The body is Markdown (the compose window's
 * formatting editor writes it), turned into HTML when it is sent, or plain text when it says so.
 */
export interface OutgoingMail {
  /** When to send it, ISO 8601, for Send Later; left out to send now. */
  readonly sendAt?: string | undefined;
  readonly accountId: AccountId;
  readonly mode: ComposeMode;
  /** The message replied to or forwarded; required unless the mode is `New`. */
  readonly original?: MailMessageId | undefined;
  readonly to: ReadonlyArray<MailAddress>;
  readonly cc: ReadonlyArray<MailAddress>;
  readonly bcc: ReadonlyArray<MailAddress>;
  readonly subject: string;
  readonly body: string;
  /** Send the body as the plain text it is, rather than reading its Markdown. */
  readonly isPlainText?: boolean | undefined;
  /** Files the user added, staged in the main process first. */
  readonly attachments?: ReadonlyArray<StagedAttachmentId> | undefined;
  /** Pictures shown inside the body (`![name](cid:<id>)`), staged like files; PNG, JPEG, GIF or WebP. */
  readonly inlineImages?: ReadonlyArray<StagedAttachmentId> | undefined;
  /** The forwarded original's files the user kept; a forward's only. */
  readonly forwardedAttachments?: ReadonlyArray<MailAttachmentId> | undefined;
  /** The draft this message was written as, kept here, deleted once it is sent. */
  readonly draftLocalId?: LocalDraftId | undefined;
  /** The draft this message was written as in the account, deleted once it is sent. */
  readonly draftRemoteId?: MailMessageId | undefined;
}
