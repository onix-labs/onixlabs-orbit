import type { Account } from '@shared/accounts/account';
import type { AccountCapability } from '@shared/accounts/account-capability';
import type { AccountId } from '@shared/accounts/account-id';
import { AccountProvider } from '@shared/accounts/account-provider';
import type { ConnectedAccount } from '@shared/accounts/connected-account';

import { AccountDirectory } from './account-directory';
import type { AccountLapsedListener } from './account-lapsed-listener';
import type { AccountPasswordStore } from './account-password-store';
import { AccountSignInRequiredError } from './account-sign-in-required-error';
import type { AccountStore } from './account-store';
import type { AccountTokenStore } from './account-token-store';
import { hasGrantedScope } from './oauth/has-granted-scope';
import type { OAuthClient } from './oauth/oauth-client';
import { OAuthGrantRefusedError } from './oauth/oauth-grant-refused-error';
import type { OAuthProviderConfig } from './oauth/oauth-provider-config';
import type { OAuthTokens } from './oauth/oauth-tokens';
import { pretendAccessToken } from './pretend-access-token';
import type { SignInSettingsStore } from './sign-in-settings-store';
import type { StoredTokens } from './stored-tokens';

function withoutSignInState(account: ConnectedAccount): Account {
  return {
    id: account.id,
    provider: account.provider,
    email: account.email,
    displayName: account.displayName,
    capabilities: account.capabilities,
  };
}

/**
 * The {@link AccountDirectory} mail provides to every part: the accounts in the database, and
 * access tokens from the secret store, refreshed when they expire. Concurrent requests for the
 * same account share one refresh, so a rotating refresh token is never spent twice.
 */
export class OrbitAccountDirectory extends AccountDirectory {
  private readonly tokens: Map<AccountId, StoredTokens> = new Map<AccountId, StoredTokens>();
  private readonly refreshing: Map<AccountId, Promise<StoredTokens>> = new Map<AccountId, Promise<StoredTokens>>();
  private readonly lapsedListeners: Set<AccountLapsedListener> = new Set<AccountLapsedListener>();
  /** Access tokens a service refused before they expired, which are refreshed rather than reused. */
  private readonly refusedTokens: Map<AccountId, string> = new Map<AccountId, string>();

  public constructor(
    private readonly accounts: AccountStore,
    private readonly tokenStore: AccountTokenStore,
    private readonly passwords: AccountPasswordStore,
    private readonly settings: SignInSettingsStore,
    private readonly client: OAuthClient,
    private readonly now: () => number,
  ) {
    super();
  }

  public async list(capability?: AccountCapability): Promise<ReadonlyArray<Account>> {
    const accounts: ReadonlyArray<ConnectedAccount> = await this.accounts.list();
    return accounts
      .filter(
        (account: ConnectedAccount): boolean => capability === undefined || account.capabilities.includes(capability),
      )
      .map(withoutSignInState);
  }

  public async get(accountId: AccountId): Promise<Account | undefined> {
    const account: ConnectedAccount | undefined = await this.accounts.get(accountId);
    return account === undefined ? undefined : withoutSignInState(account);
  }

  public async getPassword(accountId: AccountId): Promise<string | undefined> {
    const account: ConnectedAccount | undefined = await this.accounts.get(accountId);
    const usesPassword: boolean =
      account?.provider === AccountProvider.ICloud ||
      account?.provider === AccountProvider.Imap ||
      account?.provider === AccountProvider.CalDav;
    if (account === undefined || !usesPassword || account.needsSignIn) {
      return undefined;
    }
    return this.passwords.read(accountId);
  }

  public async reportPasswordRefused(accountId: AccountId): Promise<void> {
    const account: ConnectedAccount | undefined = await this.accounts.get(accountId);
    if (account !== undefined && !account.needsSignIn) {
      await this.lapse(accountId);
    }
  }

  public override async reportAccessTokenRefused(accountId: AccountId, accessToken: string): Promise<void> {
    this.refusedTokens.set(accountId, accessToken);
    this.tokens.delete(accountId);
    await Promise.resolve();
  }

  public override async reportSignInRefused(accountId: AccountId): Promise<void> {
    const account: ConnectedAccount | undefined = await this.accounts.get(accountId);
    if (account !== undefined && account.provider !== AccountProvider.Pretend && !account.needsSignIn) {
      await this.lapse(accountId);
    }
  }

  /** Tells the parts listening that the accounts changed; the account manager calls it. */
  public accountsChanged(): void {
    this.announceChanged();
  }

  /**
   * Tells the parts listening that an account was removed, so they clear what they keep for it.
   * @param accountId The account.
   */
  public async accountRemoved(accountId: AccountId): Promise<void> {
    await this.announceRemoved(accountId);
  }

  // One consent covers every scope Orbit uses for a provider, so the scopes asked for here are not
  // requested separately; a part asking for more than Orbit's list would need a new consent.
  public async getAccessToken(accountId: AccountId, _scopes: ReadonlyArray<string>): Promise<string> {
    const account: ConnectedAccount | undefined = await this.accounts.get(accountId);
    if (account === undefined) {
      throw new AccountSignInRequiredError(accountId);
    }
    if (account.provider === AccountProvider.Pretend) {
      return pretendAccessToken;
    }
    if (
      account.provider === AccountProvider.ICloud ||
      account.provider === AccountProvider.Imap ||
      account.provider === AccountProvider.CalDav
    ) {
      // iCloud, mail servers and calendar servers sign in with a password (see getPassword), never a token.
      throw new AccountSignInRequiredError(accountId);
    }
    if (account.needsSignIn) {
      throw new AccountSignInRequiredError(accountId);
    }
    const tokens: StoredTokens | undefined = this.tokens.get(accountId) ?? (await this.tokenStore.read(accountId));
    if (tokens === undefined) {
      await this.lapse(accountId);
      throw new AccountSignInRequiredError(accountId);
    }
    if (tokens.expiresAt > this.now() && this.refusedTokens.get(accountId) !== tokens.accessToken) {
      this.tokens.set(accountId, tokens);
      return tokens.accessToken;
    }
    return (await this.refresh(account, tokens)).accessToken;
  }

  public override async hasGrantedScope(accountId: AccountId, scope: string): Promise<boolean> {
    const account: ConnectedAccount | undefined = await this.accounts.get(accountId);
    if (account === undefined || account.provider === AccountProvider.Pretend) {
      return false;
    }
    const tokens: StoredTokens | undefined = this.tokens.get(accountId) ?? (await this.tokenStore.read(accountId));
    return tokens !== undefined && hasGrantedScope(tokens.scope, scope);
  }

  /**
   * Keeps fresh tokens from a sign-in, so the first request does not read them back.
   * @param accountId The account.
   * @param tokens Its tokens.
   */
  public remember(accountId: AccountId, tokens: StoredTokens): void {
    this.tokens.set(accountId, tokens);
  }

  public forget(accountId: AccountId): void {
    this.tokens.delete(accountId);
    this.refusedTokens.delete(accountId);
    this.refreshing.delete(accountId);
  }

  public onLapsed(listener: AccountLapsedListener): void {
    this.lapsedListeners.add(listener);
  }

  private async refresh(account: ConnectedAccount, tokens: StoredTokens): Promise<StoredTokens> {
    const running: Promise<StoredTokens> | undefined = this.refreshing.get(account.id);
    if (running !== undefined) {
      return running;
    }
    const refresh: Promise<StoredTokens> = this.runRefresh(account, tokens);
    this.refreshing.set(account.id, refresh);
    try {
      return await refresh;
    } finally {
      this.refreshing.delete(account.id);
    }
  }

  private async runRefresh(account: ConnectedAccount, tokens: StoredTokens): Promise<StoredTokens> {
    const config: OAuthProviderConfig | undefined = await this.settings.configFor(account.provider);
    if (config === undefined) {
      throw new AccountSignInRequiredError(account.id);
    }
    let fresh: OAuthTokens;
    try {
      fresh = await this.client.refresh(config, tokens.refreshToken, tokens.scope);
    } catch (error: unknown) {
      if (error instanceof OAuthGrantRefusedError) {
        await this.lapse(account.id);
        throw new AccountSignInRequiredError(account.id, { cause: error });
      }
      throw error;
    }
    const stored: StoredTokens = {
      accessToken: fresh.accessToken,
      refreshToken: fresh.refreshToken,
      expiresAt: fresh.expiresAt,
      scope: fresh.scope === '' ? tokens.scope : fresh.scope,
    };
    await this.tokenStore.save(account.id, stored);
    this.tokens.set(account.id, stored);
    this.refusedTokens.delete(account.id);
    return stored;
  }

  private async lapse(accountId: AccountId): Promise<void> {
    this.forget(accountId);
    await this.accounts.setNeedsSignIn(accountId, true);
    for (const listener of this.lapsedListeners) {
      listener(accountId);
    }
  }
}
