import type { AccountId } from './account-id';

/**
 * Connects any other calendar account (Fastmail, Nextcloud, a work server) over CalDAV, or signs
 * one in again. The password goes to the main process once, to be tried with the server and locked
 * in the keychain; it never comes back to a window.
 */
export interface ConnectCalDavRequest {
  readonly email: string;
  readonly password: string;
  /** The server's address as the user typed it; left out to find it from the email address. */
  readonly serverUrl?: string | undefined;
  /** The name to sign in with; left out to use the email address. */
  readonly username?: string | undefined;
  /** The user insisted on a server without encryption, having been warned. */
  readonly allowsUnencrypted: boolean;
  /** Another origin the server sent Orbit on to, which the user confirmed may have the password. */
  readonly trustedOrigin?: string | undefined;
  /** The account to sign in again; left out to add one. */
  readonly accountId?: AccountId | undefined;
}
