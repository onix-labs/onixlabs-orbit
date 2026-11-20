import type { Account } from '@shared/accounts/account';
import type { AccountCapability } from '@shared/accounts/account-capability';
import type { AccountId } from '@shared/accounts/account-id';

import { AccountDirectory } from '../../accounts/account-directory';

/**
 * An {@link AccountDirectory} with accounts, tokens and passwords set by the test.
 */
export class FakeAccountDirectory extends AccountDirectory {
  public readonly tokenRequests: Array<ReadonlyArray<string>> = [];

  public constructor(
    private readonly accounts: ReadonlyArray<Account>,
    private readonly passwords: ReadonlyMap<AccountId, string> = new Map<AccountId, string>(),
  ) {
    super();
  }

  public async list(capability?: AccountCapability): Promise<ReadonlyArray<Account>> {
    return Promise.resolve(
      this.accounts.filter(
        (account: Account): boolean => capability === undefined || account.capabilities.includes(capability),
      ),
    );
  }

  public async get(accountId: AccountId): Promise<Account | undefined> {
    return Promise.resolve(this.accounts.find((account: Account): boolean => account.id === accountId));
  }

  public async getPassword(accountId: AccountId): Promise<string | undefined> {
    return Promise.resolve(this.passwords.get(accountId));
  }

  public async getAccessToken(accountId: AccountId, scopes: ReadonlyArray<string>): Promise<string> {
    this.tokenRequests.push(scopes);
    return Promise.resolve(`token-for-${accountId}`);
  }
}
