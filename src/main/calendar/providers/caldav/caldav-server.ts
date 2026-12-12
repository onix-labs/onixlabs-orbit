import type { PasswordDestinationPolicy } from './password-destination-policy';

/**
 * A CalDAV server an account's calendars are on, and where its password may go.
 */
export interface CalDavServer {
  /** Where discovery starts. */
  readonly url: string;
  /** The name to sign in with; left out to use the account's email. */
  readonly username?: string | undefined;
  /** How messages name the server: "iCloud", or its host. */
  readonly name: string;
  /** Checked before every request, redirects included, so the password goes nowhere else. */
  readonly mayReceivePassword: PasswordDestinationPolicy;
  /** What the user is told when Orbit has no password to send. */
  readonly missingPasswordMessage: string;
  /** What the user is told when the server refuses the password. */
  readonly refusedPasswordMessage: string;
}
