import type { AccountProvider } from './account-provider';

/**
 * A request to connect a new account. Signing in happens in the user's own browser.
 */
export interface AddAccountRequest {
  readonly provider: AccountProvider;
}
