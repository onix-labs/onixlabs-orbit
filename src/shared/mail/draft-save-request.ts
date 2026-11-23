import type { LocalDraftId } from './local-draft-id';
import type { MailMessageId } from './mail-message-id';
import type { OutgoingMail } from './outgoing-mail';

/**
 * A message being written, saved as it is typed: on this computer first, then in the account's
 * Drafts folder, replacing the same draft each time.
 */
export interface DraftSaveRequest {
  /** The message's id on this computer, once it has one. */
  readonly localId?: LocalDraftId | undefined;
  /** Its draft in the account, once it has one. */
  readonly remoteId?: MailMessageId | undefined;
  readonly mail: OutgoingMail;
}
