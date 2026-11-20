import type { AccountRequest } from '@shared/accounts/account-request';
import { AccountProvider } from '@shared/accounts/account-provider';
import type { AddAccountRequest } from '@shared/accounts/add-account-request';
import type { ConnectedAccount } from '@shared/accounts/connected-account';
import type { ConnectedAccountsListener } from '@shared/accounts/connected-accounts-listener';
import { pretendAccount } from '@shared/accounts/pretend-account';
import { SignInOutcome } from '@shared/accounts/sign-in-outcome';
import type { SignInResult } from '@shared/accounts/sign-in-result';
import type { SignInSettings } from '@shared/accounts/sign-in-settings';
import type { SignInSettingsUpdate } from '@shared/accounts/sign-in-settings-update';
import type { AccountsApi } from '@shared/ipc/accounts-api';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';

/**
 * Accounts in memory, for {@link PreviewOrbitBridge}: the pretend account, and app registrations
 * that are kept but never used, as a plain browser cannot sign in.
 */
export class PreviewAccounts implements AccountsApi {
  private accounts: Array<ConnectedAccount> = [{ ...pretendAccount, needsSignIn: false }];
  private settings: SignInSettings = {
    microsoftClientId: '',
    hasBuiltInMicrosoftClientId: false,
    googleClientId: '',
    hasGoogleClientSecret: false,
  };
  private readonly listeners: Set<ConnectedAccountsListener> = new Set<ConnectedAccountsListener>();

  public async list(): Promise<ReadonlyArray<ConnectedAccount>> {
    return Promise.resolve([...this.accounts]);
  }

  public async add(request: AddAccountRequest): Promise<SignInResult> {
    if (request.provider === AccountProvider.Pretend) {
      const existing: ConnectedAccount | undefined = this.accounts.find(
        (account: ConnectedAccount): boolean => account.id === pretendAccount.id,
      );
      if (existing !== undefined) {
        return {
          outcome: SignInOutcome.Reconnected,
          account: existing,
          message: 'The pretend account is already here.',
        };
      }
      const added: ConnectedAccount = { ...pretendAccount, needsSignIn: false };
      this.accounts.push(added);
      this.changed();
      return { outcome: SignInOutcome.Added, account: added, message: 'Added the pretend account.' };
    }
    const configured: boolean =
      request.provider === AccountProvider.Microsoft
        ? this.settings.microsoftClientId !== ''
        : this.settings.googleClientId !== '' && this.settings.hasGoogleClientSecret;
    return Promise.resolve(
      configured
        ? { outcome: SignInOutcome.Failed, account: undefined, message: 'Signing in needs the Orbit app.' }
        : { outcome: SignInOutcome.NotConfigured, account: undefined, message: 'Enter the app registration first.' },
    );
  }

  public async reconnect(_request: AccountRequest): Promise<SignInResult> {
    return Promise.resolve({
      outcome: SignInOutcome.Failed,
      account: undefined,
      message: 'Signing in needs the Orbit app.',
    });
  }

  public async cancelSignIn(): Promise<boolean> {
    return Promise.resolve(false);
  }

  public async remove(request: AccountRequest): Promise<boolean> {
    const before: number = this.accounts.length;
    this.accounts = this.accounts.filter((account: ConnectedAccount): boolean => account.id !== request.accountId);
    this.changed();
    return Promise.resolve(this.accounts.length < before);
  }

  public async getSignInSettings(): Promise<SignInSettings> {
    return Promise.resolve(this.settings);
  }

  public async updateSignInSettings(update: SignInSettingsUpdate): Promise<SignInSettings> {
    this.settings = {
      microsoftClientId: update.microsoftClientId ?? this.settings.microsoftClientId,
      hasBuiltInMicrosoftClientId: false,
      googleClientId: update.googleClientId ?? this.settings.googleClientId,
      hasGoogleClientSecret:
        update.googleClientSecret === undefined
          ? this.settings.hasGoogleClientSecret
          : update.googleClientSecret !== '',
    };
    return Promise.resolve(this.settings);
  }

  public onChanged(listener: ConnectedAccountsListener): Unsubscribe {
    this.listeners.add(listener);
    return (): void => {
      this.listeners.delete(listener);
    };
  }

  private changed(): void {
    for (const listener of this.listeners) {
      listener([...this.accounts]);
    }
  }
}
