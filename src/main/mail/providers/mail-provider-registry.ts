import type { Account } from '@shared/accounts/account';
import type { AccountId } from '@shared/accounts/account-id';

import type { MailProvider } from './mail-provider';
import type { MailProviderFactory } from './mail-provider-factory';

/**
 * One {@link MailProvider} per account, made the first time it is needed, so a provider's cached
 * state (such as Graph's well-known folder ids) lasts.
 */
export class MailProviderRegistry {
  private readonly providers: Map<AccountId, MailProvider> = new Map<AccountId, MailProvider>();

  public constructor(private readonly factory: MailProviderFactory) {}

  public for(account: Account): MailProvider {
    const existing: MailProvider | undefined = this.providers.get(account.id);
    if (existing !== undefined) {
      return existing;
    }
    const provider: MailProvider = this.factory.create(account);
    this.providers.set(account.id, provider);
    return provider;
  }

  public forget(accountId: AccountId): void {
    void this.providers.get(accountId)?.close();
    this.providers.delete(accountId);
  }
}
