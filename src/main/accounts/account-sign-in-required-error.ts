/**
 * An account's sign-in expired or was revoked, and the user must sign in again.
 */
export class AccountSignInRequiredError extends Error {
  public constructor(accountId: string, options?: ErrorOptions) {
    super(`The account ${accountId} needs to sign in again.`, options);
    this.name = 'AccountSignInRequiredError';
  }
}
