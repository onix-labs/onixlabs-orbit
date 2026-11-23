import type { MailServerSettings } from '../mail/mail-server-settings';
import type { AccountId } from './account-id';

/**
 * Connects any other mail account (IMAP and SMTP), or signs one in again, with its address and
 * password. The password goes to the main process once, to be tried with the servers and locked in
 * the keychain; it never comes back to a window.
 */
export interface ConnectMailServerRequest {
  readonly email: string;
  readonly password: string;
  /** The servers; left out to use the ones Orbit knows or guesses for the address. */
  readonly settings?: MailServerSettings | undefined;
  /** The account to sign in again; left out to add one. */
  readonly accountId?: AccountId | undefined;
}
