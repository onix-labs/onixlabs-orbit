import type { AccountId } from '@shared/accounts/account-id';

/**
 * Clears what a part keeps for an account that is being removed (mail's cache, a calendar's copy).
 */
export type AccountRemovedListener = (accountId: AccountId) => Promise<void>;
