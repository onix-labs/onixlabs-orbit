import type { Account } from '@shared/accounts/account';

import type { MailProvider } from './mail-provider';

/**
 * Makes the {@link MailProvider} for an account.
 */
export abstract class MailProviderFactory {
  public abstract create(account: Account): MailProvider;
}
