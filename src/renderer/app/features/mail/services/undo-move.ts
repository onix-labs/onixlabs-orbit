import type { AccountId } from '@shared/accounts/account-id';
import type { MailFolderId } from '@shared/mail/mail-folder-id';
import type { MovedMessage } from '@shared/mail/moved-message';

/**
 * Messages of one account a move took somewhere, to put back.
 */
export interface UndoMove {
  readonly accountId: AccountId;
  readonly moved: ReadonlyArray<MovedMessage>;
  /** Where they went, when it was a named folder (for Gmail's labels). */
  readonly landedIn: MailFolderId | undefined;
}
