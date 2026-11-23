import type { AccountId } from '../accounts/account-id';
import type { LocalDraftId } from './local-draft-id';
import type { MailMessageId } from './mail-message-id';

/**
 * A message being written, by whichever ids it has, as when the user discards it.
 */
export interface DraftRef {
  readonly accountId: AccountId;
  readonly localId?: LocalDraftId | undefined;
  readonly remoteId?: MailMessageId | undefined;
}
