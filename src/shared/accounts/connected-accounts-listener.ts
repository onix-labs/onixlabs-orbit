import type { ConnectedAccount } from './connected-account';

/**
 * Receives the connected accounts each time one is added, removed or needs to sign in again.
 */
export type ConnectedAccountsListener = (accounts: ReadonlyArray<ConnectedAccount>) => void;
