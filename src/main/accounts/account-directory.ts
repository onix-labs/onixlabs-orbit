import type { Account } from '@shared/accounts/account';
import type { AccountCapability } from '@shared/accounts/account-capability';
import type { AccountId } from '@shared/accounts/account-id';

import { AccessTokenSource } from './access-token-source';

/**
 * The accounts the user connected, shared by mail, calendar and to-dos, so one Microsoft sign-in
 * serves them all.
 */
export abstract class AccountDirectory extends AccessTokenSource {
  public abstract list(capability?: AccountCapability): Promise<ReadonlyArray<Account>>;

  public abstract get(accountId: AccountId): Promise<Account | undefined>;

  /** For password-based accounts such as iCloud (an app-specific password). */
  public abstract getPassword(accountId: AccountId): Promise<string | undefined>;
}
