import type { Account } from './account';

/**
 * An account as Settings shows it: the account, and whether its sign-in has lapsed.
 */
export interface ConnectedAccount extends Account {
  /** The refresh token was refused (expired, revoked or the password changed): the user must sign in again. */
  readonly needsSignIn: boolean;
  /**
   * The account signed in before Orbit asked for a permission it now uses (Microsoft's mailbox
   * settings, for Outlook category colours and out-of-office replies). Everything else works;
   * reconnecting grants it.
   */
  readonly needsNewPermission?: boolean | undefined;
}
