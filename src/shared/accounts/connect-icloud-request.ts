import type { AccountId } from './account-id';

/**
 * Connects an iCloud account, or signs one in again, with its Apple Account email and an
 * app-specific password. The password goes to the main process once, to be checked with iCloud and
 * locked in the keychain; it never comes back to a window.
 */
export interface ConnectICloudRequest {
  readonly email: string;
  readonly password: string;
  /** The account to sign in again; left out to add one. */
  readonly accountId?: AccountId | undefined;
}
