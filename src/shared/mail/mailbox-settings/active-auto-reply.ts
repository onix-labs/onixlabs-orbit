import type { AccountId } from '../../accounts/account-id';

/**
 * An account whose out-of-office reply is answering mail now.
 */
export interface ActiveAutoReply {
  readonly accountId: AccountId;
  readonly email: string;
  /** When a scheduled reply stops, as an ISO 8601 instant. */
  readonly endsAt?: string | undefined;
}
