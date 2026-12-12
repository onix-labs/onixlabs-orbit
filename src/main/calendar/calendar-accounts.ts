import type { Account } from '@shared/accounts/account';
import { AccountCapability } from '@shared/accounts/account-capability';
import type { AccountId } from '@shared/accounts/account-id';

import type { AccountDirectory } from '../accounts/account-directory';

/**
 * The accounts the calendar may use. Mail owns sign-in and may not have provided a directory (it
 * starts first, but may be missing in a build without it), in which case only Orbit's own and
 * subscribed calendars are available.
 */
export class CalendarAccounts {
  public constructor(public readonly directory: AccountDirectory | undefined) {}

  public get isAvailable(): boolean {
    return this.directory !== undefined;
  }

  /** The accounts connected for calendars. */
  public async list(): Promise<ReadonlyArray<Account>> {
    return this.directory === undefined ? [] : this.directory.list(AccountCapability.Calendar);
  }

  /** The accounts that send mail, which can send the invitations of meetings on Orbit's own calendars. */
  public async mailAccounts(): Promise<ReadonlyArray<Account>> {
    return this.directory === undefined ? [] : this.directory.list(AccountCapability.Mail);
  }

  public async get(accountId: AccountId): Promise<Account | undefined> {
    return this.directory?.get(accountId);
  }

  /** Every address the user has connected, to find them among an invitation's attendees. */
  public async ownEmails(): Promise<ReadonlyArray<string>> {
    if (this.directory === undefined) {
      return [];
    }
    const accounts: ReadonlyArray<Account> = await this.directory.list();
    return accounts.map((account: Account): string => account.email.toLowerCase());
  }
}
