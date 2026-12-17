import type { AccountId } from '../../accounts/account-id';
import type { AutoReply } from './auto-reply';

/**
 * Sets an account's out-of-office reply.
 */
export interface SaveAutoReplyRequest {
  readonly accountId: AccountId;
  readonly autoReply: AutoReply;
}
