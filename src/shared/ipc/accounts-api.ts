import type { AccountRequest } from '../accounts/account-request';
import type { AddAccountRequest } from '../accounts/add-account-request';
import type { ConnectCalDavRequest } from '../accounts/connect-caldav-request';
import type { ConnectCalDavResult } from '../accounts/connect-caldav-result';
import type { ConnectICloudRequest } from '../accounts/connect-icloud-request';
import type { ConnectMailServerRequest } from '../accounts/connect-mail-server-request';
import type { GuessMailServersRequest } from '../mail/guess-mail-servers-request';
import type { MailServerGuess } from '../mail/mail-server-guess';
import type { ConnectedAccount } from '../accounts/connected-account';
import type { ConnectedAccountsListener } from '../accounts/connected-accounts-listener';
import type { SignInResult } from '../accounts/sign-in-result';
import type { SignInSettings } from '../accounts/sign-in-settings';
import type { SignInSettingsUpdate } from '../accounts/sign-in-settings-update';
import type { Unsubscribe } from './unsubscribe';

/**
 * The accounts the user connected (shared by mail, calendar and to-dos), and signing in to them.
 * Tokens never cross to a window.
 */
export interface AccountsApi {
  list(): Promise<ReadonlyArray<ConnectedAccount>>;
  add(request: AddAccountRequest): Promise<SignInResult>;
  reconnect(request: AccountRequest): Promise<SignInResult>;
  /** Adds an iCloud account, or signs one in again, with an app-specific password checked with iCloud first. */
  connectICloud(request: ConnectICloudRequest): Promise<SignInResult>;
  /** Adds any other mail account, or signs one in again, once its IMAP and SMTP servers accept the password. */
  connectMailServer(request: ConnectMailServerRequest): Promise<SignInResult>;
  /** The servers Orbit suggests for an address. */
  guessMailServers(request: GuessMailServersRequest): Promise<MailServerGuess>;
  /** Adds any other calendar account over CalDAV, or signs one in again, once its server finds the calendars. */
  connectCalDav(request: ConnectCalDavRequest): Promise<ConnectCalDavResult>;
  cancelSignIn(): Promise<boolean>;
  remove(request: AccountRequest): Promise<boolean>;
  getSignInSettings(): Promise<SignInSettings>;
  updateSignInSettings(update: SignInSettingsUpdate): Promise<SignInSettings>;
  onChanged(listener: ConnectedAccountsListener): Unsubscribe;
}
