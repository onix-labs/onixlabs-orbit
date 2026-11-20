import type { AccountDirectory } from '../accounts/account-directory';
import type { AccountsSlot } from '../app/accounts-slot';

/**
 * The account directory, if the part that owns sign-in (mail) has provided one. To-dos work
 * without it: only linking to Microsoft To Do needs an account.
 */
export class TodoAccounts {
  public constructor(private readonly slot: AccountsSlot) {}

  public directory(): AccountDirectory | undefined {
    try {
      return this.slot.get();
    } catch {
      return undefined;
    }
  }
}
