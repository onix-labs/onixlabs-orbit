import type { AccountId } from '@shared/accounts/account-id';
import type { ComposeMode } from '@shared/mail/compose-mode';
import type { LocalDraftId } from '@shared/mail/local-draft-id';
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
  /** The message's copy on this computer, when it is one carried on with. */
  readonly localId?: LocalDraftId | undefined;
  /** Its draft in the account, when it is one being edited. */
  readonly remoteId?: MailMessageId | undefined;
}
