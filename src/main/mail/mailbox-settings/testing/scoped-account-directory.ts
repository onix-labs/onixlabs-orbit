import type { Account } from '@shared/accounts/account';
import type { AccountCapability } from '@shared/accounts/account-capability';
import type { AccountId } from '@shared/accounts/account-id';

import { AccountDirectory } from '../../../accounts/account-directory';

/**
 * An {@link AccountDirectory} for tests whose accounts have granted every scope but those the
 * test takes away.
 */
export class ScopedAccountDirectory extends AccountDirectory {
  public readonly ungrantedScopes: Set<string> = new Set<string>();

  public constructor(private readonly accounts: ReadonlyArray<Account>) {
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

  public async getPassword(_accountId: AccountId): Promise<string | undefined> {
    return Promise.resolve(undefined);
  }

  public async reportPasswordRefused(_accountId: AccountId): Promise<void> {
    await Promise.resolve();
  }

  public async getAccessToken(_accountId: AccountId, _scopes: ReadonlyArray<string>): Promise<string> {
    return Promise.resolve('token');
  }

  public override async hasGrantedScope(_accountId: AccountId, scope: string): Promise<boolean> {
    return Promise.resolve(!this.ungrantedScopes.has(scope));
  }
}
