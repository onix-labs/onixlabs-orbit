import type { LocalDraftId } from './local-draft-id';
import type { MailMessageId } from './mail-message-id';

/**
 * Where a message being written is kept now.
 */
export interface DraftSaveResult {
  readonly localId: LocalDraftId;
  /** Its draft in the account, when it has one. */
  readonly remoteId?: MailMessageId | undefined;
  /** Whether this save reached the account; otherwise it is on this computer only, for now. */
  readonly isOnAccount: boolean;
}
