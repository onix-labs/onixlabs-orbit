import type { Account } from '@shared/accounts/account';
import type { AccountId } from '@shared/accounts/account-id';
import { AccountProvider } from '@shared/accounts/account-provider';
import type { ConnectedAccount } from '@shared/accounts/connected-account';
import type { ConnectedAccountsListener } from '@shared/accounts/connected-accounts-listener';
import { pretendAccount } from '@shared/accounts/pretend-account';
import { SignInOutcome } from '@shared/accounts/sign-in-outcome';
import type { SignInResult } from '@shared/accounts/sign-in-result';

import type { AppLogger } from '../logging/app-logger';
import { SecretStorageUnavailableError } from '../secrets/secret-storage-unavailable-error';
import type { AccountRemovedListener } from './account-removed-listener';
import type { AccountStore } from './account-store';
import type { AccountTokenStore } from './account-token-store';
import type { IdTokenClaims } from './oauth/id-token-claims';
import type { OAuthClient } from './oauth/oauth-client';
import { OAuthGrantRefusedError } from './oauth/oauth-grant-refused-error';
import type { OAuthProviderConfig } from './oauth/oauth-provider-config';
import type { OAuthSignIn } from './oauth/oauth-sign-in';
import type { OAuthTokens } from './oauth/oauth-tokens';
import { readIdTokenClaims } from './oauth/read-id-token-claims';
import { SignInCancelledError } from './oauth/sign-in-cancelled-error';
import { SignInFailedError } from './oauth/sign-in-failed-error';
import type { OrbitAccountDirectory } from './orbit-account-directory';
import { providerCapabilities } from './provider-capabilities';
import type { SignInSettingsStore } from './sign-in-settings-store';
import type { StoredTokens } from './stored-tokens';

const providerNames: ReadonlyMap<AccountProvider, string> = new Map<AccountProvider, string>([
  [AccountProvider.Microsoft, 'Microsoft'],
  [AccountProvider.Google, 'Google'],
]);

/**
 * Connects, reconnects and removes accounts. Owns the sign-in flow and tells listeners when the
 * accounts change; parts that keep data per account clear it through `onRemoved`.
 */
export class AccountManager {
  private signIn: AbortController | undefined = undefined;
  private readonly changeListeners: Set<ConnectedAccountsListener> = new Set<ConnectedAccountsListener>();
  private readonly removedListeners: Array<AccountRemovedListener> = [];

  public constructor(
    private readonly store: AccountStore,
    private readonly tokens: AccountTokenStore,
    private readonly settings: SignInSettingsStore,
    private readonly directory: OrbitAccountDirectory,
    private readonly oauth: OAuthSignIn,
    private readonly client: OAuthClient,
    private readonly newId: () => AccountId,
    private readonly now: () => number,
    private readonly logger: AppLogger,
  ) {
    directory.onLapsed((accountId: AccountId): void => {
      this.logger.warn('accounts', `${accountId} needs to sign in again.`);
      void this.notifyChanged();
    });
  }

  public async list(): Promise<ReadonlyArray<ConnectedAccount>> {
    return this.store.list();
  }

  /**
   * Connects a new account, signing in in the user's browser.
   * @param provider Who runs the account.
   * @returns Returns how it went.
   */
  public async add(provider: AccountProvider): Promise<SignInResult> {
    if (provider === AccountProvider.Pretend) {
      return this.addPretend();
    }
    return this.signInTo(provider, undefined);
  }

  /**
   * Signs an account in again after its sign-in lapsed.
   * @param accountId The account.
   * @returns Returns how it went.
   */
  public async reconnect(accountId: AccountId): Promise<SignInResult> {
    const account: ConnectedAccount | undefined = await this.store.get(accountId);
    if (account === undefined) {
      return { outcome: SignInOutcome.Failed, account: undefined, message: 'That account is no longer connected.' };
    }
    if (account.provider === AccountProvider.Pretend) {
      return { outcome: SignInOutcome.Reconnected, account, message: 'The pretend account needs no sign-in.' };
    }
    return this.signInTo(account.provider, account);
  }

  /**
   * Stops the sign-in that is waiting for the browser, if any.
   * @returns Returns `true` when one was waiting.
   */
  public cancel(): boolean {
    const running: AbortController | undefined = this.signIn;
    running?.abort();
    return running !== undefined;
  }

  /**
   * Removes an account: revokes its sign-in where the provider allows, deletes its tokens and
   * everything parts keep for it.
   * @param accountId The account.
   * @returns Returns `false` when there was no such account.
   */
  public async remove(accountId: AccountId): Promise<boolean> {
    const account: ConnectedAccount | undefined = await this.store.get(accountId);
    if (account === undefined) {
      return false;
    }
    await this.revoke(account);
    await this.tokens.delete(accountId);
    this.directory.forget(accountId);
    for (const listener of this.removedListeners) {
      await listener(accountId);
    }
    await this.store.delete(accountId);
    await this.notifyChanged();
    return true;
  }

  public onChanged(listener: ConnectedAccountsListener): void {
    this.changeListeners.add(listener);
  }

  public onRemoved(listener: AccountRemovedListener): void {
    this.removedListeners.push(listener);
  }

  public async notifyChanged(): Promise<void> {
    const accounts: ReadonlyArray<ConnectedAccount> = await this.store.list();
    for (const listener of this.changeListeners) {
      listener(accounts);
    }
  }

  private async addPretend(): Promise<SignInResult> {
    const existing: ConnectedAccount | undefined = await this.store.get(pretendAccount.id);
    if (existing !== undefined) {
      return { outcome: SignInOutcome.Reconnected, account: existing, message: 'The pretend account is already here.' };
    }
    await this.store.save(pretendAccount, this.now());
    await this.notifyChanged();
    return {
      outcome: SignInOutcome.Added,
      account: await this.store.get(pretendAccount.id),
      message: 'Added the pretend account.',
    };
  }

  private async signInTo(provider: AccountProvider, expected: ConnectedAccount | undefined): Promise<SignInResult> {
    const name: string = providerNames.get(provider) ?? provider;
    const config: OAuthProviderConfig | undefined = await this.settings.configFor(provider);
    if (config === undefined) {
      return {
        outcome: SignInOutcome.NotConfigured,
        account: undefined,
        message: `Enter your ${name} app registration in Settings › Accounts first.`,
      };
    }
    this.signIn?.abort();
    const controller: AbortController = new AbortController();
    this.signIn = controller;
    try {
      const tokens: OAuthTokens = await this.oauth.run(config, controller.signal);
      return await this.connect(provider, tokens, expected);
    } catch (error: unknown) {
      return this.failure(error, name);
    } finally {
      if (this.signIn === controller) {
        this.signIn = undefined;
      }
    }
  }

  private async connect(
    provider: AccountProvider,
    tokens: OAuthTokens,
    expected: ConnectedAccount | undefined,
  ): Promise<SignInResult> {
    if (tokens.idToken === undefined) {
      throw new SignInFailedError('The provider did not say which account signed in.');
    }
    const claims: IdTokenClaims = readIdTokenClaims(tokens.idToken);
    const email: string = claims.email ?? claims.preferredUsername ?? '';
    if (email === '') {
      throw new SignInFailedError('The provider did not give the account’s email address.');
    }
    if (expected !== undefined && expected.email.toLowerCase() !== email.toLowerCase()) {
      return {
        outcome: SignInOutcome.Failed,
        account: undefined,
        message: `You signed in as ${email}, not ${expected.email}. Try again with ${expected.email}.`,
      };
    }
    const existing: ConnectedAccount | undefined = expected ?? (await this.store.findByEmail(provider, email));
    const account: Account = {
      id: existing?.id ?? this.newId(),
      provider,
      email,
      displayName: claims.name ?? email,
      capabilities: providerCapabilities.get(provider) ?? [],
    };
    const stored: StoredTokens = {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresAt: tokens.expiresAt,
      scope: tokens.scope,
    };
    await this.tokens.save(account.id, stored);
    await this.store.save(account, this.now());
    this.directory.remember(account.id, stored);
    await this.notifyChanged();
    return {
      outcome: existing === undefined ? SignInOutcome.Added : SignInOutcome.Reconnected,
      account: await this.store.get(account.id),
      message: existing === undefined ? `Connected ${email}.` : `Signed in to ${email} again.`,
    };
  }

  private failure(error: unknown, name: string): SignInResult {
    if (error instanceof SignInCancelledError) {
      return { outcome: SignInOutcome.Cancelled, account: undefined, message: 'Signing in was cancelled.' };
    }
    if (error instanceof SignInFailedError) {
      return { outcome: SignInOutcome.Failed, account: undefined, message: error.message };
    }
    if (error instanceof OAuthGrantRefusedError) {
      return { outcome: SignInOutcome.Failed, account: undefined, message: `${name} refused the sign-in. Try again.` };
    }
    if (error instanceof SecretStorageUnavailableError) {
      return {
        outcome: SignInOutcome.Failed,
        account: undefined,
        message: 'This computer cannot keep the sign-in safely (its keychain is unavailable).',
      };
    }
    this.logger.error('accounts', `Signing in to ${name} failed.`, error);
    return {
      outcome: SignInOutcome.Failed,
      account: undefined,
      message: `Signing in to ${name} failed. Check your connection and the app registration, then try again.`,
    };
  }

  private async revoke(account: ConnectedAccount): Promise<void> {
    const config: OAuthProviderConfig | undefined = await this.settings.configFor(account.provider);
    const tokens: StoredTokens | undefined = await this.tokens.read(account.id);
    if (config === undefined || tokens === undefined) {
      return;
    }
    try {
      await this.client.revoke(config, tokens.refreshToken);
    } catch (error: unknown) {
      this.logger.warn('accounts', `Could not revoke ${account.id}; its tokens are deleted anyway.`, error);
    }
  }
}
