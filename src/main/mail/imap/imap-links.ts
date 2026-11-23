import type { Account } from '@shared/accounts/account';
import { AccountProvider } from '@shared/accounts/account-provider';
import type { MailServerSettings } from '@shared/mail/mail-server-settings';

import type { AccountDirectory } from '../../accounts/account-directory';
import { AccountSignInRequiredError } from '../../accounts/account-sign-in-required-error';
import { MailUnsupportedError } from '../errors/mail-unsupported-error';
import { iCloudMailServers } from './icloud-mail-servers';
import { ImapFlowSession } from './imap-flow-session';
import type { ImapLink } from './imap-link';
import type { MailServerSettingsStore } from './mail-server-settings-store';
import { NodemailerSmtpSender } from './nodemailer-smtp-sender';

/**
 * Opens an account's IMAP and SMTP connections: iCloud's servers with the app-specific password
 * Orbit already keeps, or the servers the user connected. A refused password lapses the account,
 * so it isn't sent again until the user enters it.
 */
export class ImapLinks {
  public constructor(
    private readonly directory: AccountDirectory,
    private readonly servers: MailServerSettingsStore,
    private readonly isICloudStandIn: boolean,
  ) {}

  public async open(account: Account): Promise<ImapLink> {
    if (account.provider === AccountProvider.ICloud && this.isICloudStandIn) {
      // The end-to-end tests stand in for iCloud's calendars only: its password never goes to Apple.
      throw new MailUnsupportedError('This test build doesn’t reach iCloud Mail.');
    }
    const settings: MailServerSettings | undefined =
      account.provider === AccountProvider.ICloud
        ? iCloudMailServers(account.email)
        : await this.servers.read(account.id);
    if (settings === undefined || (await this.directory.getPassword(account.id)) === undefined) {
      throw new AccountSignInRequiredError(account.id);
    }
    const password: () => Promise<string> = async (): Promise<string> => {
      const current: string | undefined = await this.directory.getPassword(account.id);
      if (current === undefined) {
        throw new AccountSignInRequiredError(account.id);
      }
      return current;
    };
    const refused: () => void = (): void => {
      void this.directory.reportPasswordRefused(account.id);
    };
    return {
      session: new ImapFlowSession(settings.imap, settings.imapUsername, password, settings.allowsUnencrypted, refused),
      smtp: new NodemailerSmtpSender(
        settings.smtp,
        settings.smtpUsername,
        password,
        settings.allowsUnencrypted,
        refused,
      ),
    };
  }
}
