import type { AccountId } from '@shared/accounts/account-id';
import type { ComposeMode } from '@shared/mail/compose-mode';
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
}
