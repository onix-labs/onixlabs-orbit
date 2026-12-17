import type { Account } from '@shared/accounts/account';
import type { AccountCapability } from '@shared/accounts/account-capability';
import type { AccountId } from '@shared/accounts/account-id';

import { AccountDirectory } from '../../accounts/account-directory';

/**
 * An {@link AccountDirectory} with accounts, tokens and passwords set by the test.
 */
export class FakeAccountDirectory extends AccountDirectory {
  public readonly tokenRequests: Array<ReadonlyArray<string>> = [];
  public readonly refused: Array<AccountId> = [];
  /** Scopes no account granted, as for an account connected before Orbit asked for them. */
  public readonly ungrantedScopes: Set<string> = new Set<string>();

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

  public async reportPasswordRefused(accountId: AccountId): Promise<void> {
    this.refused.push(accountId);
    await Promise.resolve();
  }

  /** Says, as the account manager does, that the accounts changed. */
  public changed(): void {
    this.announceChanged();
  }

  /**
   * Says, as the account manager does, that an account was removed.
   * @param accountId The account.
   */
  public async removed(accountId: AccountId): Promise<void> {
    await this.announceRemoved(accountId);
  }

  public override async hasGrantedScope(_accountId: AccountId, scope: string): Promise<boolean> {
    return Promise.resolve(!this.ungrantedScopes.has(scope));
  }

  public async getAccessToken(accountId: AccountId, scopes: ReadonlyArray<string>): Promise<string> {
    this.tokenRequests.push(scopes);
    return Promise.resolve(`token-for-${accountId}`);
  }
}
