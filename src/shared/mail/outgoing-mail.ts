import type { AccountId } from '../accounts/account-id';
import type { ComposeMode } from './compose-mode';
import type { MailAddress } from './mail-address';
import type { MailMessageId } from './mail-message-id';
import type { StagedAttachmentId } from './staged-attachment-id';

/**
 * A message the user wrote, to send or keep as a draft. The body is plain text with basic markdown,
 * turned into HTML when it is sent.
 */
export interface OutgoingMail {
  readonly accountId: AccountId;
  readonly mode: ComposeMode;
  /** The message replied to or forwarded; required unless the mode is `New`. */
  readonly original?: MailMessageId | undefined;
  readonly to: ReadonlyArray<MailAddress>;
  readonly cc: ReadonlyArray<MailAddress>;
  readonly bcc: ReadonlyArray<MailAddress>;
  readonly subject: string;
  readonly body: string;
  /** Files the user added, staged in the main process first. */
  readonly attachments?: ReadonlyArray<StagedAttachmentId> | undefined;
}
