import type { AccountRequest } from '@shared/accounts/account-request';
import { AccountProvider } from '@shared/accounts/account-provider';
import type { AccountId } from '@shared/accounts/account-id';
import { AccountCapability } from '@shared/accounts/account-capability';
import type { AddAccountRequest } from '@shared/accounts/add-account-request';
import type { ConnectCalDavRequest } from '@shared/accounts/connect-caldav-request';
import type { ConnectCalDavResult } from '@shared/accounts/connect-caldav-result';
import type { ConnectICloudRequest } from '@shared/accounts/connect-icloud-request';
import { normalizeCalDavAddress } from '@shared/calendar/caldav/normalize-caldav-address';
import type { ConnectMailServerRequest } from '@shared/accounts/connect-mail-server-request';
import { ConnectionSecurity } from '@shared/mail/connection-security';
import type { GuessMailServersRequest } from '@shared/mail/guess-mail-servers-request';
import { guessMailServers } from '@shared/mail/known-mail-servers';
import type { MailServerGuess } from '@shared/mail/mail-server-guess';
import { isAccountId } from '@shared/accounts/is-account-id';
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
  private added: number = 0;

  /** Makes iCloud refuse every password, as it does a wrong or revoked one. */
  public iCloudRefuses: boolean = false;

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

  /** The accounts asked to sign in again, for tests. */
  public readonly reconnected: Array<AccountRequest> = [];

  /**
   * Puts an account in the list as if it were connected, for tests and screenshots.
   * @param account The account.
   */
  public seed(account: ConnectedAccount): void {
    this.accounts = [...this.accounts.filter((other: ConnectedAccount): boolean => other.id !== account.id), account];
    this.changed();
  }

  public async reconnect(request: AccountRequest): Promise<SignInResult> {
    this.reconnected.push(request);
    return Promise.resolve({
      outcome: SignInOutcome.Failed,
      account: undefined,
      message: 'Signing in needs the Orbit app.',
    });
  }

  public async connectICloud(request: ConnectICloudRequest): Promise<SignInResult> {
    if (this.iCloudRefuses) {
      return Promise.resolve({
        outcome: SignInOutcome.Failed,
        account: undefined,
        message: 'iCloud refused that email and app-specific password.',
      });
    }
    const existing: ConnectedAccount | undefined = this.accounts.find(
      (account: ConnectedAccount): boolean =>
        account.id === request.accountId ||
        (account.provider === AccountProvider.ICloud && account.email.toLowerCase() === request.email.toLowerCase()),
    );
    const account: ConnectedAccount =
      existing === undefined
        ? {
            id: this.newId(),
            provider: AccountProvider.ICloud,
            email: request.email,
            displayName: request.email,
            capabilities: [AccountCapability.Mail, AccountCapability.Calendar],
            needsSignIn: false,
          }
        : { ...existing, needsSignIn: false };
    this.accounts = [...this.accounts.filter((other: ConnectedAccount): boolean => other.id !== account.id), account];
    this.changed();
    return Promise.resolve({
      outcome: existing === undefined ? SignInOutcome.Added : SignInOutcome.Reconnected,
      account,
      message: existing === undefined ? `Connected ${account.email}.` : `Signed in to ${account.email} again.`,
    });
  }

  /** Makes every mail server refuse the password. */
  public mailServerRefuses: boolean = false;
  /** What the last mail-server connection asked for, for tests. */
  public lastMailServer: ConnectMailServerRequest | undefined = undefined;

  public async connectMailServer(request: ConnectMailServerRequest): Promise<SignInResult> {
    this.lastMailServer = request;
    const settings: ConnectMailServerRequest['settings'] = request.settings;
    const isUnencrypted: boolean =
      settings !== undefined &&
      (settings.imap.security === ConnectionSecurity.None || settings.smtp.security === ConnectionSecurity.None);
    if (isUnencrypted && settings?.allowsUnencrypted !== true) {
      return Promise.resolve({
        outcome: SignInOutcome.Failed,
        account: undefined,
        message: 'That server isn’t encrypted.',
      });
    }
    if (this.mailServerRefuses) {
      return Promise.resolve({
        outcome: SignInOutcome.Failed,
        account: undefined,
        message: 'The mail server refused that address and password.',
      });
    }
    const existing: ConnectedAccount | undefined = this.accounts.find(
      (account: ConnectedAccount): boolean =>
        account.id === request.accountId ||
        (account.provider === AccountProvider.Imap && account.email.toLowerCase() === request.email.toLowerCase()),
    );
    const account: ConnectedAccount =
      existing === undefined
        ? {
            id: this.newId(),
            provider: AccountProvider.Imap,
            email: request.email,
            displayName: request.email,
            capabilities: [AccountCapability.Mail],
            needsSignIn: false,
          }
        : { ...existing, needsSignIn: false };
    this.accounts = [...this.accounts.filter((other: ConnectedAccount): boolean => other.id !== account.id), account];
    this.changed();
    return Promise.resolve({
      outcome: existing === undefined ? SignInOutcome.Added : SignInOutcome.Reconnected,
      account,
      message: existing === undefined ? `Connected ${account.email}.` : `Signed in to ${account.email} again.`,
    });
  }

  /** Makes every calendar server refuse the password. */
  public calDavRefuses: boolean = false;
  /** Makes the calendar server send Orbit on to this origin until the user confirms it. */
  public calDavRedirectsTo: string | undefined = undefined;
  /** What the last calendar-server connection asked for, for tests. */
  public lastCalDav: ConnectCalDavRequest | undefined = undefined;

  public async connectCalDav(request: ConnectCalDavRequest): Promise<ConnectCalDavResult> {
    this.lastCalDav = request;
    const address: string | undefined =
      request.serverUrl === undefined || request.serverUrl === ''
        ? `https://${request.email.slice(request.email.indexOf('@') + 1)}/`
        : normalizeCalDavAddress(request.serverUrl);
    if (address === undefined) {
      return Promise.resolve({
        outcome: SignInOutcome.Failed,
        account: undefined,
        message: 'That isn’t a server address.',
      });
    }
    if (address.startsWith('http:') && !request.allowsUnencrypted) {
      return Promise.resolve({
        outcome: SignInOutcome.Failed,
        account: undefined,
        message: 'That server isn’t encrypted.',
      });
    }
    if (this.calDavRedirectsTo !== undefined && request.trustedOrigin !== this.calDavRedirectsTo) {
      return Promise.resolve({
        outcome: SignInOutcome.Failed,
        account: undefined,
        message: `The server sent Orbit on to ${new URL(this.calDavRedirectsTo).host}.`,
        redirectedTo: this.calDavRedirectsTo,
      });
    }
    if (this.calDavRefuses) {
      return Promise.resolve({
        outcome: SignInOutcome.Failed,
        account: undefined,
        message: 'The calendar server refused that user name and password.',
      });
    }
    const existing: ConnectedAccount | undefined = this.accounts.find(
      (account: ConnectedAccount): boolean =>
        account.id === request.accountId ||
        (account.provider === AccountProvider.CalDav && account.email.toLowerCase() === request.email.toLowerCase()),
    );
    const account: ConnectedAccount =
      existing === undefined
        ? {
            id: this.newId(),
            provider: AccountProvider.CalDav,
            email: request.email,
            displayName: request.email,
            capabilities: [AccountCapability.Calendar],
            needsSignIn: false,
          }
        : { ...existing, needsSignIn: false };
    this.accounts = [...this.accounts.filter((other: ConnectedAccount): boolean => other.id !== account.id), account];
    this.changed();
    return Promise.resolve({
      outcome: existing === undefined ? SignInOutcome.Added : SignInOutcome.Reconnected,
      account,
      message: existing === undefined ? `Connected ${account.email}.` : `Signed in to ${account.email} again.`,
    });
  }

  public async guessMailServers(request: GuessMailServersRequest): Promise<MailServerGuess> {
    return Promise.resolve(guessMailServers(request.email));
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

  private newId(): AccountId {
    this.added++;
    const id: string = `account-preview-${String(this.added)}`;
    if (!isAccountId(id)) {
      throw new Error('A preview account id did not have the expected shape.');
    }
    return id;
  }

  private changed(): void {
    for (const listener of this.listeners) {
      listener([...this.accounts]);
    }
  }
}
