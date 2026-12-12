import type { Account } from '@shared/accounts/account';

import type { CalDavServer } from './caldav-server';

/**
 * Finds the CalDAV server an account's calendars are on.
 */
export abstract class CalDavServerSource {
  /**
   * @param account The account.
   * @returns Returns the server, or `undefined` when Orbit no longer knows it.
   */
  public abstract serverFor(account: Account): Promise<CalDavServer | undefined>;
}
