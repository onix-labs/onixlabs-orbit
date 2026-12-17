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

  /**
   * Whether the account granted a scope, for a part that needs one some accounts lack (a scope
   * Orbit began asking for after they were connected), so it can skip what it can't do rather
   * than be refused. Sources that keep no record of scopes say every scope is granted.
   * @param _accountId The account.
   * @param _scope The scope, such as `MailboxSettings.ReadWrite`.
   * @returns Returns `true` when it was granted.
   */
  public async hasGrantedScope(_accountId: AccountId, _scope: string): Promise<boolean> {
    return Promise.resolve(true);
  }

  /**
   * Says that a service refused a token it was handed (HTTP 401) before it expired, as happens when
   * the user changes their password or revokes Orbit elsewhere. The next `getAccessToken` then
   * refreshes rather than handing out the same token. Sources that keep no tokens ignore it.
   * @param _accountId The account.
   * @param _accessToken The token refused.
   */
  public async reportAccessTokenRefused(_accountId: AccountId, _accessToken: string): Promise<void> {
    await Promise.resolve();
  }

  /**
   * Says that a service refused even a freshly refreshed token, so the sign-in itself is gone: the
   * account shows "Sign in again" and no more tokens are handed out until then. Sources that keep
   * no sign-in state ignore it.
   * @param _accountId The account.
   */
  public async reportSignInRefused(_accountId: AccountId): Promise<void> {
    await Promise.resolve();
  }
}
