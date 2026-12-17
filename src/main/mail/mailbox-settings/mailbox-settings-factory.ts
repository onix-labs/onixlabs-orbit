import type { Account } from '@shared/accounts/account';
import { AccountProvider } from '@shared/accounts/account-provider';

import type { AccessTokenSource } from '../../accounts/access-token-source';
import type { HttpClient } from '../../net/http-client';
import { GmailClient } from '../gmail/gmail-client';
import { GraphClient } from '../graph/graph-client';
import { GmailMailboxSettingsProvider } from './gmail-mailbox-settings-provider';
import { GraphMailboxSettingsProvider } from './graph-mailbox-settings-provider';
import type { MailboxSettingsProvider } from './mailbox-settings-provider';
import { PretendMailboxSettingsProvider } from './pretend-mailbox-settings-provider';

/**
 * Makes the out-of-office and rules provider for an account's service: Outlook through Graph,
 * Gmail through its API, and the pretend inbox in memory. Mail servers and iCloud have none Orbit
 * can reach (Sieve and the like are left for later).
 */
export class MailboxSettingsFactory {
  private readonly pretend: PretendMailboxSettingsProvider = new PretendMailboxSettingsProvider();

  public constructor(
    private readonly http: HttpClient,
    private readonly tokens: AccessTokenSource,
  ) {}

  public create(account: Account): MailboxSettingsProvider | undefined {
    switch (account.provider) {
      case AccountProvider.Microsoft:
        return new GraphMailboxSettingsProvider(new GraphClient(this.http, this.tokens, account.id));
      case AccountProvider.Google:
        return new GmailMailboxSettingsProvider(new GmailClient(this.http, this.tokens, account.id));
      case AccountProvider.Pretend:
        return this.pretend;
      case AccountProvider.ICloud:
      case AccountProvider.Imap:
      case AccountProvider.CalDav:
        return undefined;
    }
  }
}
