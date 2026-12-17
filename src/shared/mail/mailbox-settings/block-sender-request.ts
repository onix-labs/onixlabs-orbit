import type { AccountId } from '../../accounts/account-id';

/**
 * Blocks a sender in one account: the service bins their mail as it arrives.
 */
export interface BlockSenderRequest {
  readonly accountId: AccountId;
  readonly address: string;
}
