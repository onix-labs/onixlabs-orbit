import type { Account } from '@shared/accounts/account';
import { AccountCapability } from '@shared/accounts/account-capability';
import type { AccountId } from '@shared/accounts/account-id';
import { AccountProvider } from '@shared/accounts/account-provider';
import type { ConnectMailServerRequest } from '@shared/accounts/connect-mail-server-request';
import type { ConnectedAccount } from '@shared/accounts/connected-account';
import { SignInOutcome } from '@shared/accounts/sign-in-outcome';
import type { SignInResult } from '@shared/accounts/sign-in-result';
import { ConnectionSecurity } from '@shared/mail/connection-security';
import { guessMailServers } from '@shared/mail/known-mail-servers';
import type { MailServerGuess } from '@shared/mail/mail-server-guess';
import type { MailServerSettings } from '@shared/mail/mail-server-settings';

import type { AccountPasswordStore } from '../../accounts/account-password-store';
import type { AccountStore } from '../../accounts/account-store';
import type { AppLogger } from '../../logging/app-logger';
import { NetworkError } from '../../net/network-error';
import { SecretStorageUnavailableError } from '../../secrets/secret-storage-unavailable-error';
import { MailUnsupportedError } from '../errors/mail-unsupported-error';
import { ImapSignInRefusedError } from './imap-sign-in-refused-error';
import type { MailServerCheck } from './mail-server-check';
import { MailServerCertificateError } from './mail-server-certificate-error';
import type { MailServerSettingsStore } from './mail-server-settings-store';

function failed(message: string): SignInResult {
  return { outcome: SignInOutcome.Failed, account: undefined, message };
}

/**
 * Connects mail accounts on any IMAP and SMTP server, or signs them in again: their servers are
 * signed in to first, and nothing is kept unless both accept. A server that isn't encrypted is
 * refused unless the user insisted.
 */
export class MailServerAccounts {
  public constructor(
    private readonly accounts: AccountStore,
    private readonly passwords: AccountPasswordStore,
    private readonly servers: MailServerSettingsStore,
    private readonly checker: MailServerCheck,
    private readonly newId: () => AccountId,
    private readonly now: () => number,
    private readonly changed: () => Promise<void>,
    private readonly logger: AppLogger,
  ) {}

  public guess(email: string): MailServerGuess {
    return guessMailServers(email);
  }

  public async connect(request: ConnectMailServerRequest): Promise<SignInResult> {
    const expected: ConnectedAccount | undefined =
      request.accountId === undefined ? undefined : await this.accounts.get(request.accountId);
    if (request.accountId !== undefined && expected?.provider !== AccountProvider.Imap) {
      return failed('That account is no longer connected.');
    }
    if (expected !== undefined && expected.email.toLowerCase() !== request.email.toLowerCase()) {
      return failed(`This account is ${expected.email}. To connect ${request.email}, add it as a new account.`);
    }
    const settings: MailServerSettings =
      request.settings ??
      (expected === undefined ? undefined : await this.servers.read(expected.id)) ??
      guessMailServers(request.email).settings;
    const isUnencrypted: boolean =
      settings.imap.security === ConnectionSecurity.None || settings.smtp.security === ConnectionSecurity.None;
    if (isUnencrypted && !settings.allowsUnencrypted) {
      return failed(
        'That server isn’t encrypted, so your password and mail would cross the network where anyone could read them. Choose SSL/TLS or STARTTLS, or say you understand the risk.',
      );
    }
    try {
      await this.checker.check(settings, request.password);
    } catch (error: unknown) {
      return this.checkFailure(error, settings);
    }
    const existing: ConnectedAccount | undefined =
      expected ?? (await this.accounts.findByEmail(AccountProvider.Imap, request.email));
    const account: Account = {
      id: existing?.id ?? this.newId(),
      provider: AccountProvider.Imap,
      email: existing?.email ?? request.email,
      displayName: existing?.displayName ?? request.email,
      capabilities: [AccountCapability.Mail],
    };
    try {
      await this.passwords.save(account.id, request.password);
    } catch (error: unknown) {
      if (error instanceof SecretStorageUnavailableError) {
        return failed('This computer cannot keep the password safely (its keychain is unavailable).');
      }
      throw error;
    }
    await this.servers.save(account.id, settings);
    await this.accounts.save(account, this.now());
    await this.changed();
    return {
      outcome: existing === undefined ? SignInOutcome.Added : SignInOutcome.Reconnected,
      account: await this.accounts.get(account.id),
      message: existing === undefined ? `Connected ${account.email}.` : `Signed in to ${account.email} again.`,
    };
  }

  private checkFailure(error: unknown, settings: MailServerSettings): SignInResult {
    if (error instanceof ImapSignInRefusedError) {
      return failed(
        'The mail server refused that address and password. Some providers (Yahoo, AOL, Fastmail) need an app password made in their security settings.',
      );
    }
    if (error instanceof MailServerCertificateError) {
      return failed(
        `${settings.imap.host} or ${settings.smtp.host} showed a certificate that isn’t for it, or can’t be trusted, so Orbit stopped before sending the password. Check the server names.`,
      );
    }
    if (error instanceof NetworkError) {
      return failed(`${error.message} Check the server names and ports.`);
    }
    if (error instanceof MailUnsupportedError) {
      return failed(error.message);
    }
    this.logger.warn('mail', 'Connecting a mail server failed.', error);
    return failed('Orbit could not sign in to the mail server. Check the settings and try again.');
  }
}
