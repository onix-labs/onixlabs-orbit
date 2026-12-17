import type { Account } from '@shared/accounts/account';
import { AccountProvider } from '@shared/accounts/account-provider';
import type { PretendMailbox } from '@shared/mail/pretend/pretend-mailbox';

import type { AccessTokenSource } from '../accounts/access-token-source';
import type { AppLogger } from '../logging/app-logger';
import type { HttpClient } from '../net/http-client';
import { MailUnsupportedError } from './errors/mail-unsupported-error';
import { GmailClient } from './gmail/gmail-client';
import { GmailMailProvider } from './gmail/gmail-mail-provider';
import { GraphAttachmentUploader } from './graph/graph-attachment-uploader';
import { GraphClient } from './graph/graph-client';
import { GraphMailProvider } from './graph/graph-mail-provider';
import type { ImapLink } from './imap/imap-link';
import type { ImapLinks } from './imap/imap-links';
import { ImapMailProvider } from './imap/imap-mail-provider';
import { PretendMailProvider } from './pretend/pretend-mail-provider';
import type { MailProvider } from './providers/mail-provider';
import { MailProviderFactory } from './providers/mail-provider-factory';

/**
 * Makes Microsoft Graph, Gmail or pretend providers, by the account's provider.
 */
export class OrbitMailProviderFactory extends MailProviderFactory {
  public constructor(
    private readonly http: HttpClient,
    private readonly tokens: AccessTokenSource,
    private readonly pretend: PretendMailbox,
    private readonly now: () => number,
    private readonly isPretendOffline: () => boolean = (): boolean => false,
    private readonly imap?: ImapLinks | undefined,
    private readonly onInboxChanged: () => void = (): void => undefined,
    private readonly logger?: AppLogger | undefined,
  ) {
    super();
  }

  public create(account: Account): MailProvider {
    switch (account.provider) {
      case AccountProvider.Microsoft: {
        const graph: GraphClient = new GraphClient(this.http, this.tokens, account.id);
        return new GraphMailProvider(
          graph,
          account,
          this.now,
          new GraphAttachmentUploader(graph, this.http),
          (message: string, error: unknown): void => {
            this.logger?.warn('mail', message, error);
          },
        );
      }
      case AccountProvider.Google:
        return new GmailMailProvider(new GmailClient(this.http, this.tokens, account.id), account, this.now);
      case AccountProvider.Pretend:
        return new PretendMailProvider(this.pretend, this.now, this.isPretendOffline);
      case AccountProvider.ICloud:
      case AccountProvider.Imap: {
        const links: ImapLinks | undefined = this.imap;
        if (links === undefined) {
          throw new MailUnsupportedError('This account’s mail can’t be read here.');
        }
        return new ImapMailProvider(
          account,
          async (): Promise<ImapLink> => links.open(account),
          this.now,
          this.onInboxChanged,
        );
      }
      case AccountProvider.CalDav:
        // A calendar-only account; mail never lists it.
        throw new MailUnsupportedError('This account has calendars only, no mail.');
    }
  }
}
