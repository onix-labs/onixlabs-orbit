import type { AccountDirectory } from '../accounts/account-directory';

/**
 * Where the module that owns sign-in puts the account directory, for the modules that start after
 * it. Reading it before it is provided is a start-order bug, so it throws.
 */
export class AccountsSlot {
  private directory: AccountDirectory | undefined = undefined;

  public provide(directory: AccountDirectory): void {
    if (this.directory !== undefined) {
      throw new Error('The account directory was already provided.');
    }
    this.directory = directory;
  }

  public get(): AccountDirectory {
    if (this.directory === undefined) {
      throw new Error('No module has provided the account directory yet.');
    }
    return this.directory;
  }
}
