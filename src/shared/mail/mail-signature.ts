import type { AccountId } from '../accounts/account-id';

/**
 * The signature an account's new messages (and, if the user wants, its replies) end with.
 */
export interface MailSignature {
  readonly accountId: AccountId;
  /** Plain text, as the user typed it; empty for none. */
  readonly text: string;
  /** Whether replies and forwards get it too. */
  readonly isOnReplies: boolean;
}
