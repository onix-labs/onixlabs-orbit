import type { Account } from '@shared/accounts/account';
import type { AccountCapability } from '@shared/accounts/account-capability';
import type { AccountId } from '@shared/accounts/account-id';

import { AccessTokenSource } from './access-token-source';
import type { AccountRemovedListener } from './account-removed-listener';
import type { AccountsChangedListener } from './accounts-changed-listener';

/**
 * The accounts the user connected, shared by mail, calendar and to-dos, so one Microsoft sign-in
 * serves them all. Parts that keep data per account hear here when accounts come and go.
 */
export abstract class AccountDirectory extends AccessTokenSource {
  private readonly changedListeners: Set<AccountsChangedListener> = new Set<AccountsChangedListener>();
  private readonly removedListeners: Array<AccountRemovedListener> = [];

  public abstract list(capability?: AccountCapability): Promise<ReadonlyArray<Account>>;
  public abstract get(accountId: AccountId): Promise<Account | undefined>;

  /**
   * For password-based accounts such as iCloud (an app-specific password).
   * @param accountId The account.
   * @returns Returns the password, or `undefined` when there is none or the account must sign in
   * again (so a refused password is not sent again and again).
   */
  public abstract getPassword(accountId: AccountId): Promise<string | undefined>;

  /**
   * Says that a server refused a password-based account's password (it was revoked, or changed),
   * so the account shows "Sign in again" and the password is not sent again until then.
   * @param accountId The account.
   */
  public abstract reportPasswordRefused(accountId: AccountId): Promise<void>;

  /** Calls the listener whenever an account is added, removed, signed in again, or lapses. */
  public onAccountsChanged(listener: AccountsChangedListener): void {
    this.changedListeners.add(listener);
  }

  /** Calls the listener once an account is removed, to clear what a part keeps for it. */
  public onAccountRemoved(listener: AccountRemovedListener): void {
    this.removedListeners.push(listener);
  }

  protected announceChanged(): void {
    for (const listener of this.changedListeners) {
      listener();
    }
  }

  protected async announceRemoved(accountId: AccountId): Promise<void> {
    for (const listener of this.removedListeners) {
      await listener(accountId);
    }
  }
}
