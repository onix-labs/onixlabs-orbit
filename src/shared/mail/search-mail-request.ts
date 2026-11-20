import type { AccountId } from '../accounts/account-id';

/**
 * A request to search the mail Orbit keeps on the computer.
 */
export interface SearchMailRequest {
  readonly query: string;
  /** One account; left out for every account. */
  readonly accountId?: AccountId | undefined;
  readonly limit: number;
}
