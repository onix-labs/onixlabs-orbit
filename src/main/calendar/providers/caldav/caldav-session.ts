import type { AccountId } from '@shared/accounts/account-id';

import type { CalDavServer } from './caldav-server';

/**
 * One piece of work with a CalDAV server: where, and the credentials to send there alone.
 */
export interface CalDavSession {
  readonly server: CalDavServer;
  readonly authorization: string;
  /** The account, whose password is marked refused if the server refuses it; none while checking a new one. */
  readonly accountId?: AccountId | undefined;
}
