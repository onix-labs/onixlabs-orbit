import type { AccountId } from '@shared/accounts/account-id';

/**
 * Hands out a current OAuth access token for a connected account, refreshing it when needed.
 * Mail and calendar providers depend on this, not on how sign-in works.
 */
export abstract class AccessTokenSource {
  /**
   * @param accountId The account.
   * @param scopes The OAuth scopes the call needs.
   * @returns Returns the access token.
   * @throws AccountSignInRequiredError when the user must sign in again.
   */
  public abstract getAccessToken(accountId: AccountId, scopes: ReadonlyArray<string>): Promise<string>;
}
