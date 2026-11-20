import type { AccountId } from '@shared/accounts/account-id';

import type { SecretStore } from '../secrets/secret-store';

/**
 * The app-specific passwords of password-based accounts (iCloud), encrypted in the secret store.
 * Never in the database, never sent to a window, never logged.
 */
export class AccountPasswordStore {
  public constructor(private readonly secrets: SecretStore) {}

  public async save(accountId: AccountId, password: string): Promise<void> {
    await this.secrets.save(this.nameOf(accountId), password);
  }

  public async read(accountId: AccountId): Promise<string | undefined> {
    const password: string | undefined = await this.secrets.read(this.nameOf(accountId));
    return password === '' ? undefined : password;
  }

  public async delete(accountId: AccountId): Promise<void> {
    await this.secrets.delete(this.nameOf(accountId));
  }

  private nameOf(accountId: AccountId): string {
    return `accounts:password:${accountId}`;
  }
}
