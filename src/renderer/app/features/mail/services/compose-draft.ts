import type { AccountId } from '@shared/accounts/account-id';
import type { ComposeMode } from '@shared/mail/compose-mode';
import type { MailAttachment } from '@shared/mail/mail-attachment';
import type { MailMessageId } from '@shared/mail/mail-message-id';

/**
 * What the compose dialog starts with, as the user would type it.
 */
export interface ComposeDraft {
  readonly mode: ComposeMode;
  readonly accountId: AccountId | undefined;
  readonly original: MailMessageId | undefined;
  readonly to: string;
  readonly cc: string;
  readonly bcc: string;
  readonly subject: string;
  readonly body: string;
  /** A forward's original files, which go with it unless the user removes them. */
  readonly forwardable?: ReadonlyArray<MailAttachment> | undefined;
}
