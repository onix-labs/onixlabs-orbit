import { AccountCapability } from '@shared/accounts/account-capability';
import type { Account } from '@shared/accounts/account';
import type { AccountId } from '@shared/accounts/account-id';
import { AccountProvider } from '@shared/accounts/account-provider';
import { ComposeMode } from '@shared/mail/compose-mode';
import type { MailFolder } from '@shared/mail/mail-folder';
import { MailFolderRole } from '@shared/mail/mail-folder-role';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import { beforeEach, describe, expect, it } from 'vitest';

import { AccessTokenSource } from '../../accounts/access-token-source';
import { HttpMethod } from '../../net/http-method';
import type { HttpRequest } from '../../net/http-request';
import { ScriptedHttpClient } from '../../net/scripted-http-client';
import { UnexpectedResponseError } from '../../net/unexpected-response-error';
import { asAccountId } from '../../testing/as-account-id';
import { asFolderId } from '../../testing/as-folder-id';
import { asMessageId } from '../../testing/as-message-id';
import { asThreadId } from '../../testing/as-thread-id';
import { MailThrottledError } from '../errors/mail-throttled-error';
import type { FetchedMessage } from '../providers/fetched-message';
import type { FolderSyncPage } from '../providers/folder-sync-page';
import { GraphClient } from './graph-client';
import { GraphMailProvider } from './graph-mail-provider';

class FixedTokens extends AccessTokenSource {
  public async getAccessToken(_accountId: AccountId, _scopes: ReadonlyArray<string>): Promise<string> {
    return Promise.resolve('graph-token');
  }
}

const account: Account = {
  id: asAccountId('account-outlook'),
  provider: AccountProvider.Microsoft,
  email: 'ada@outlook.example',
  displayName: 'Ada',
  capabilities: [AccountCapability.Mail],
};

const message: Readonly<Record<string, unknown>> = {
  id: 'AAMk-1',
  conversationId: 'conv-1',
  subject: 'Hello',
  bodyPreview: 'Hi there',
  from: { emailAddress: { name: 'Sam', address: 'sam@example.com' } },
  toRecipients: [{ emailAddress: { name: 'Ada', address: 'ada@outlook.example' } }],
  receivedDateTime: '2026-11-20T08:00:00Z',
  isRead: false,
  flag: { flagStatus: 'flagged' },
  hasAttachments: true,
  parentFolderId: 'inbox-id',
};

describe('GraphMailProvider', (): void => {
  let http: ScriptedHttpClient;
  let provider: GraphMailProvider;

  beforeEach((): void => {
    http = new ScriptedHttpClient();
    provider = new GraphMailProvider(new GraphClient(http, new FixedTokens(), account.id), account, (): number =>
      Date.parse('2026-11-20T09:00:00Z'),
    );
  });

  function inbox(): MailFolder {
    return {
      accountId: account.id,
      id: asFolderId('inbox-id'),
      name: 'Inbox',
      role: MailFolderRole.Inbox,
      unreadCount: 0,
      totalCount: 0,
    };
  }

  it('names folders by their well-known role and lists subfolders', async (): Promise<void> => {
    http
      .reply({ method: HttpMethod.Get, url: /mailFolders\/inbox\?/, body: { id: 'inbox-id' } })
      .reply({ method: HttpMethod.Get, url: /mailFolders\/sentitems\?/, body: { id: 'sent-id' } })
      .reply({
        method: HttpMethod.Get,
        url: /mailFolders\/(drafts|archive|junkemail|deleteditems)\?/,
        status: 404,
        repeat: true,
      })
      .reply({
        method: HttpMethod.Get,
        url: /mailFolders\?\$top/,
        body: {
          value: [
            { id: 'sent-id', displayName: 'Sent Items', unreadItemCount: 0, totalItemCount: 4, childFolderCount: 0 },
            { id: 'inbox-id', displayName: 'Inbox', unreadItemCount: 3, totalItemCount: 9, childFolderCount: 1 },
          ],
        },
      })
      .reply({
        method: HttpMethod.Get,
        url: /inbox-id\/childFolders/,
        body: { value: [{ id: 'receipts-id', displayName: 'Receipts', unreadItemCount: 1, totalItemCount: 2 }] },
      });
    const folders: ReadonlyArray<MailFolder> = await provider.listFolders();
    expect(folders.map((folder: MailFolder): string => `${folder.role}:${folder.name}`)).toEqual([
      'inbox:Inbox',
      'sent:Sent Items',
      'other:Inbox / Receipts',
    ]);
    expect(http.sent[0]?.headers['authorization']).toBe('Bearer graph-token');
  });

  it('syncs a folder with a delta query, following its links and noting removals', async (): Promise<void> => {
    http
      .reply({
        method: HttpMethod.Get,
        url: /inbox-id\/messages\/delta\?/,
        body: { value: [message], '@odata.nextLink': 'https://graph.microsoft.com/v1.0/next-page' },
      })
      .reply({
        method: HttpMethod.Get,
        url: 'https://graph.microsoft.com/v1.0/next-page',
        body: {
          value: [{ id: 'AAMk-0', '@removed': { reason: 'deleted' } }],
          '@odata.deltaLink': 'https://graph.microsoft.com/v1.0/delta-2',
        },
      });
    const first: FolderSyncPage = await provider.syncFolder(inbox(), undefined);
    expect(first.changed[0]).toMatchObject({
      id: 'AAMk-1',
      isRead: false,
      isFlagged: true,
      from: { address: 'sam@example.com' },
    });
    expect(first.hasMore).toBe(true);
    expect(decodeURIComponent(http.sent[0]?.url ?? '')).toContain('receivedDateTime ge 2026-10-21');
    expect(http.sent[0]?.headers['prefer']).toBe('odata.maxpagesize=50');
    const second: FolderSyncPage = await provider.syncFolder(inbox(), first.cursor);
    expect(second).toMatchObject({
      removed: ['AAMk-0'],
      hasMore: false,
      cursor: 'https://graph.microsoft.com/v1.0/delta-2',
    });
  });

  it('syncs without the date filter if a mailbox refuses it', async (): Promise<void> => {
    http.reply({ method: HttpMethod.Get, url: /delta\?.*filter/, status: 400 }).reply({
      method: HttpMethod.Get,
      url: /delta\?\$select=[^&]*$/,
      body: { value: [message], '@odata.deltaLink': 'https://graph.microsoft.com/v1.0/d' },
    });
    const page: FolderSyncPage = await provider.syncFolder(inbox(), undefined);
    expect(page.changed).toHaveLength(1);
    expect(http.sent).toHaveLength(2);
  });

  it('starts a folder over when its delta token has expired (410 Gone)', async (): Promise<void> => {
    http.reply({ method: HttpMethod.Get, url: 'https://graph.microsoft.com/v1.0/old-delta', status: 410 }).reply({
      method: HttpMethod.Get,
      url: /mailFolders\/inbox-id\/messages\/delta\?/,
      body: { value: [message], '@odata.deltaLink': 'https://graph.microsoft.com/v1.0/new-delta' },
    });
    const page: FolderSyncPage = await provider.syncFolder(inbox(), 'https://graph.microsoft.com/v1.0/old-delta');
    expect(page).toMatchObject({ replacesAll: true, cursor: 'https://graph.microsoft.com/v1.0/new-delta' });
    expect(page.changed).toHaveLength(1);
  });

  it('follows the folder list onto its next page', async (): Promise<void> => {
    http
      .reply({ method: HttpMethod.Get, url: /mailFolders\/[a-z]+\?\$select=id$/, status: 404, repeat: true })
      .reply({
        method: HttpMethod.Get,
        url: /mailFolders\?\$top=100/,
        body: {
          value: [{ id: 'one', displayName: 'One' }],
          '@odata.nextLink': 'https://graph.microsoft.com/v1.0/me/mailFolders?$skip=100',
        },
      })
      .reply({
        method: HttpMethod.Get,
        url: /mailFolders\?\$skip=100/,
        body: { value: [{ id: 'two', displayName: 'Two' }] },
      });
    const folders: ReadonlyArray<MailFolder> = await provider.listFolders();
    expect(folders.map((folder: MailFolder): string => folder.name)).toEqual(['One', 'Two']);
  });

  it('refuses to send the token to a paging link outside Graph', async (): Promise<void> => {
    await expect(provider.syncFolder(inbox(), 'https://evil.example/steal')).rejects.toBeInstanceOf(
      UnexpectedResponseError,
    );
    expect(http.sent).toHaveLength(0);
  });

  it('reports throttling with the wait Graph asked for', async (): Promise<void> => {
    http.reply({ method: HttpMethod.Get, url: /delta/, status: 429 });
    await expect(provider.syncFolder(inbox(), undefined)).rejects.toBeInstanceOf(MailThrottledError);
  });

  it('reads a whole message with its attachments', async (): Promise<void> => {
    http.reply({
      method: HttpMethod.Get,
      url: /messages\/AAMk-1\?/,
      body: {
        ...message,
        body: { contentType: 'html', content: '<p>Hi</p>' },
        ccRecipients: [],
        replyTo: [],
        attachments: [{ id: 'att-1', name: 'a.pdf', contentType: 'application/pdf', size: 10, isInline: false }],
      },
    });
    const summary: MailMessageSummary = {
      accountId: account.id,
      id: asMessageId('AAMk-1'),
      folderId: asFolderId('inbox-id'),
      threadId: asThreadId('conv-1'),
      from: { name: 'Sam', address: 'sam@example.com' },
      to: [],
      subject: 'Hello',
      preview: '',
      receivedAt: '2026-11-20T08:00:00.000Z',
      isRead: false,
      isFlagged: true,
      hasAttachments: true,
    };
    const fetched: FetchedMessage = await provider.getMessage(summary);
    expect(fetched.body).toEqual({ kind: 'html', content: '<p>Hi</p>' });
    expect(fetched.attachments[0]?.name).toBe('a.pdf');
    expect(http.sent[0]?.headers['prefer']).toBe('outlook.body-content-type="html"');
  });

  it('replies with the markdown body rendered as HTML', async (): Promise<void> => {
    http.reply({ method: HttpMethod.Post, url: /AAMk-1\/replyAll$/, status: 202, body: '' });
    const original: MailMessageSummary = {
      accountId: account.id,
      id: asMessageId('AAMk-1'),
      folderId: asFolderId('inbox-id'),
      threadId: asThreadId('conv-1'),
      from: { name: 'Sam', address: 'sam@example.com' },
      to: [],
      subject: 'Hello',
      preview: '',
      receivedAt: '2026-11-20T08:00:00.000Z',
      isRead: true,
      isFlagged: false,
      hasAttachments: false,
    };
    await provider.send(
      {
        accountId: account.id,
        mode: ComposeMode.ReplyAll,
        original: original.id,
        to: [{ name: 'Sam', address: 'sam@example.com' }],
        cc: [],
        bcc: [],
        subject: 'Re: Hello',
        body: 'Thanks **Sam**',
      },
      original,
    );
    const request: HttpRequest | undefined = http.sent[0];
    expect(request?.body).toContain('<strong>Sam</strong>');
    expect(request?.body).toContain('"toRecipients":[{"emailAddress":{"name":"Sam","address":"sam@example.com"}}]');
  });
});
