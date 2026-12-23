import type { Account } from '@shared/accounts/account';
import { AccountCapability } from '@shared/accounts/account-capability';
import type { AccountId } from '@shared/accounts/account-id';
import { AccountProvider } from '@shared/accounts/account-provider';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import type { MailSearchFilters } from '@shared/mail/mail-search-filters';
import { describe, expect, it } from 'vitest';

import { AccessTokenSource } from '../../accounts/access-token-source';
import { asAccountId } from '../../testing/as-account-id';
import { GmailClient } from '../gmail/gmail-client';
import { GmailMailProvider } from '../gmail/gmail-mail-provider';
import { GraphAttachmentUploader } from '../graph/graph-attachment-uploader';
import { GraphClient } from '../graph/graph-client';
import { GraphMailProvider } from '../graph/graph-mail-provider';
import type { MailProvider } from '../providers/mail-provider';
import { FakeGmailSearchServer } from './testing/fake-gmail-search-server';
import { FakeGraphSearchServer } from './testing/fake-graph-search-server';
import type { SearchTestMessage } from './testing/search-test-message';

class FixedTokens extends AccessTokenSource {
  public async getAccessToken(_accountId: AccountId, _scopes: ReadonlyArray<string>): Promise<string> {
    return Promise.resolve('token');
  }
}

const plain: SearchTestMessage = {
  id: 'plain',
  fromName: 'Sam Rivera',
  fromAddress: 'sam@example.com',
  toAddress: 'ada@example.com',
  subject: 'Budget',
  text: 'The budget for spring',
  receivedAt: '2026-01-15T12:00:00.000Z',
  isRead: true,
  isFlagged: false,
  hasAttachment: false,
};

const mailbox: ReadonlyArray<SearchTestMessage> = [
  plain,
  { ...plain, id: 'unread', isRead: false },
  { ...plain, id: 'flagged', isFlagged: true },
  { ...plain, id: 'unread-flagged-file', isRead: false, isFlagged: true, hasAttachment: true },
  { ...plain, id: 'file', hasAttachment: true },
  { ...plain, id: 'from-lee', fromName: 'Lee Wong', fromAddress: 'lee@example.com' },
  { ...plain, id: 'to-team', toAddress: 'team@example.com' },
  { ...plain, id: 'other-words', subject: 'Lunch', text: 'Noodles?' },
  // Either side of two midnights, where services' clocks would disagree.
  { ...plain, id: 'just-before-10th', receivedAt: '2026-01-09T23:59:59.000Z' },
  { ...plain, id: 'start-of-10th', receivedAt: '2026-01-10T00:00:00.000Z' },
  { ...plain, id: 'end-of-19th', receivedAt: '2026-01-19T23:59:59.000Z' },
  { ...plain, id: 'start-of-20th', receivedAt: '2026-01-20T00:00:00.000Z' },
];

function accountOf(provider: AccountProvider): Account {
  return {
    id: asAccountId(`account-${provider}`),
    provider,
    email: 'ada@example.com',
    displayName: 'Ada',
    capabilities: [AccountCapability.Mail],
  };
}

function outlook(): MailProvider {
  const account: Account = accountOf(AccountProvider.Microsoft);
  const http: FakeGraphSearchServer = new FakeGraphSearchServer(mailbox);
  const graph: GraphClient = new GraphClient(http, new FixedTokens(), account.id);
  return new GraphMailProvider(graph, account, (): number => 0, new GraphAttachmentUploader(graph, http));
}

function gmail(): MailProvider {
  const account: Account = accountOf(AccountProvider.Google);
  const http: FakeGmailSearchServer = new FakeGmailSearchServer(mailbox);
  return new GmailMailProvider(new GmailClient(http, new FixedTokens(), account.id), account, (): number => 0);
}

async function find(provider: MailProvider, query: string, filters: MailSearchFilters): Promise<ReadonlyArray<string>> {
  return (await provider.searchServer(query, filters, undefined, 50)).messages
    .map((message: MailMessageSummary): string => message.id)
    .sort();
}

const allIds: ReadonlyArray<string> = mailbox.map((message: SearchTestMessage): string => message.id);

describe('Searching Outlook and Gmail with the same filters', (): void => {
  it.each<[string, string, MailSearchFilters, ReadonlyArray<string>]>([
    ['words', 'noodles', {}, ['other-words']],
    ['a sender', '', { from: 'Lee Wong' }, ['from-lee']],
    ['a recipient', '', { to: 'team@example.com' }, ['to-team']],
    ['files', '', { hasAttachment: true }, ['unread-flagged-file', 'file']],
    ['unread mail', '', { isUnread: true }, ['unread', 'unread-flagged-file']],
    ['flagged mail', '', { isFlagged: true }, ['flagged', 'unread-flagged-file']],
    ['a first day', '', { after: '2026-01-10' }, allIds.filter((id: string): boolean => id !== 'just-before-10th')],
    ['a last day', '', { before: '2026-01-20' }, allIds.filter((id: string): boolean => id !== 'start-of-20th')],
    [
      'everything at once',
      'budget',
      {
        from: 'sam',
        to: 'ada',
        hasAttachment: true,
        isUnread: true,
        isFlagged: true,
        after: '2026-01-10',
        before: '2026-01-20',
      },
      ['unread-flagged-file'],
    ],
    ['the services’ own syntax, as text', 'from:lee OR (a) -b "c" {d} \\', {}, []],
  ])(
    'finds the same mail by %s',
    async (
      _name: string,
      query: string,
      filters: MailSearchFilters,
      expected: ReadonlyArray<string>,
    ): Promise<void> => {
      const [fromOutlook, fromGmail]: ReadonlyArray<ReadonlyArray<string>> = await Promise.all([
        find(outlook(), query, filters),
        find(gmail(), query, filters),
      ]);

      expect(fromOutlook).toEqual([...expected].sort());
      expect(fromGmail).toEqual([...expected].sort());
    },
  );
});
