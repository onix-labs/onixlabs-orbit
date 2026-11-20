import type { AccountId } from '@shared/accounts/account-id';

/**
 * Hears that an account's sign-in lapsed and the user must sign in again.
 */
export type AccountLapsedListener = (accountId: AccountId) => void;
