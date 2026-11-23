import type { Account } from '@shared/accounts/account';
import { AccountCapability } from '@shared/accounts/account-capability';
import type { AccountId } from '@shared/accounts/account-id';
import { AccountProvider } from '@shared/accounts/account-provider';
import { ComposeMode } from '@shared/mail/compose-mode';
import { MailCategory } from '@shared/mail/mail-category';
import type { MailFolder } from '@shared/mail/mail-folder';
import { MailFolderRole } from '@shared/mail/mail-folder-role';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import type { OutgoingMail } from '@shared/mail/outgoing-mail';
import { beforeEach, describe, expect, it } from 'vitest';

import { AccessTokenSource } from '../../accounts/access-token-source';
import { HttpMethod } from '../../net/http-method';
import type { HttpRequest } from '../../net/http-request';
import { ScriptedHttpClient } from '../../net/scripted-http-client';
import { asAccountId } from '../../testing/as-account-id';
import { asFolderId } from '../../testing/as-folder-id';
import { asMessageId } from '../../testing/as-message-id';
import { asThreadId } from '../../testing/as-thread-id';
import { MailThrottledError } from '../errors/mail-throttled-error';
import type { FetchedMessage } from '../providers/fetched-message';
import type { FolderSyncPage } from '../providers/folder-sync-page';
import type { BatchOutcome } from '../providers/batch-outcome';
import type { OlderPage } from '../providers/older-page';
import type { SearchHits } from '../providers/search-hits';
import { GmailClient } from './gmail-client';
import { GmailMailProvider } from './gmail-mail-provider';

class FixedTokens extends AccessTokenSource {
  public async getAccessToken(_accountId: AccountId, _scopes: ReadonlyArray<string>): Promise<string> {
    return Promise.resolve('gmail-token');
  }
}

const account: Account = {
  id: asAccountId('account-gmail'),
  provider: AccountProvider.Google,
  email: 'ada@gmail.example',
  displayName: 'Ada',
  capabilities: [AccountCapability.Mail],
};

const inbox: MailFolder = {
  accountId: account.id,
  id: asFolderId('INBOX'),
  name: 'Inbox',
  role: MailFolderRole.Inbox,
  unreadCount: 0,
  totalCount: 0,
};

function metadataOf(id: string, labels: ReadonlyArray<string>): unknown {
  return {
    id,
    threadId: `thread-${id}`,
    labelIds: labels,
    snippet: 'It&#39;s ready',
    internalDate: '1795161600000',
    payload: {
      mimeType: 'multipart/mixed',
      headers: [
        { name: 'From', value: '"Sam Rivera" <sam@example.com>' },
        { name: 'To', value: 'ada@gmail.example' },
        { name: 'Subject', value: 'Report' },
      ],
    },
  };
}

describe('GmailMailProvider', (): void => {
  let http: ScriptedHttpClient;
  let provider: GmailMailProvider;

  beforeEach((): void => {
    http = new ScriptedHttpClient();
    provider = new GmailMailProvider(new GmailClient(http, new FixedTokens(), account.id), account, (): number => 0);
  });

  it('shows system labels as folders, in order, and hides the rest', async (): Promise<void> => {
    http
      .reply({
        method: HttpMethod.Get,
        url: /\/labels$/,
        body: {
          labels: [
            { id: 'Label_1', name: 'Receipts', type: 'user' },
            { id: 'CATEGORY_PROMOTIONS', name: 'CATEGORY_PROMOTIONS', type: 'system' },
            { id: 'INBOX', name: 'INBOX', type: 'system' },
          ],
        },
      })
      .reply({
        method: HttpMethod.Get,
        url: /labels\/INBOX$/,
        body: { id: 'INBOX', name: 'INBOX', messagesUnread: 2, messagesTotal: 5 },
      })
      .reply({
        method: HttpMethod.Get,
        url: /labels\/Label_1$/,
        body: { id: 'Label_1', name: 'Receipts', messagesUnread: 0, messagesTotal: 1 },
      });
    const folders: ReadonlyArray<MailFolder> = await provider.listFolders();
    expect(
      folders.map((folder: MailFolder): string => `${folder.role}:${folder.name}:${String(folder.unreadCount)}`),
    ).toEqual(['inbox:Inbox:2', 'all:All Mail:0', 'other:Receipts:0']);
  });

  it('shows nested labels under their parents, with every label listed', async (): Promise<void> => {
    const many: ReadonlyArray<unknown> = Array.from({ length: 60 }, (_unused: unknown, index: number): unknown => ({
      id: `Label_${String(index + 10)}`,
      name: `Extra ${String(index)}`,
      type: 'user',
    }));
    http
      .reply({
        method: HttpMethod.Get,
        url: /\/labels$/,
        body: {
          labels: [
            { id: 'Label_1', name: 'Projects', type: 'user' },
            { id: 'Label_2', name: 'Projects/Orbit', type: 'user' },
            { id: 'Label_3', name: 'Projects/Orbit/Releases', type: 'user' },
            ...many,
          ],
        },
      })
      .reply({
        method: HttpMethod.Get,
        url: /labels\/Label_\d+$/,
        repeat: true,
        body: { id: 'Label_x', name: 'x' },
      });

    const folders: ReadonlyArray<MailFolder> = await provider.listFolders();

    expect(folders.filter((folder: MailFolder): boolean => folder.role === MailFolderRole.Other)).toHaveLength(63);
    expect(folders.find((folder: MailFolder): boolean => folder.id === 'Label_3')).toMatchObject({
      name: 'Releases',
      parentId: 'Label_2',
    });
  });

  it('renames a label with the labels inside it', async (): Promise<void> => {
    const labels: unknown = {
      labels: [
        { id: 'Label_1', name: 'Projects', type: 'user' },
        { id: 'Label_2', name: 'Projects/Orbit', type: 'user' },
        { id: 'Label_9', name: 'Projectsish', type: 'user' },
      ],
    };
    http
      .reply({ method: HttpMethod.Get, url: /\/labels$/, repeat: true, body: labels })
      .reply({ method: HttpMethod.Patch, url: /labels\/Label_\d$/, repeat: true, body: { id: 'Label_1', name: 'x' } });
    const projects: MailFolder = {
      accountId: account.id,
      id: asFolderId('Label_1'),
      name: 'Projects',
      role: MailFolderRole.Other,
      unreadCount: 0,
      totalCount: 0,
    };

    await provider.renameFolder(projects, 'Work');

    const renamed: ReadonlyArray<unknown> = http.sent
      .filter((request: HttpRequest): boolean => request.method === HttpMethod.Patch)
      .map((request: HttpRequest): unknown => JSON.parse(request.body ?? '{}'));
    expect(renamed).toEqual([{ name: 'Work' }, { name: 'Work/Orbit' }]);
  });

  it('notes the inbox tab Gmail sorted each message into', async (): Promise<void> => {
    http
      .reply({ method: HttpMethod.Get, url: /\/profile$/, body: { historyId: '100' } })
      .reply({
        method: HttpMethod.Get,
        url: /\/messages\?labelIds=INBOX/,
        body: { messages: [{ id: 'm1' }, { id: 'm2' }] },
      })
      .reply({
        method: HttpMethod.Get,
        url: /messages\/m1\?format=metadata/,
        body: metadataOf('m1', ['INBOX', 'CATEGORY_PROMOTIONS']),
      })
      .reply({ method: HttpMethod.Get, url: /messages\/m2\?format=metadata/, body: metadataOf('m2', ['INBOX']) });
    const page: FolderSyncPage = await provider.syncFolder(inbox, undefined);
    const byId: ReadonlyMap<string, MailMessageSummary> = new Map<string, MailMessageSummary>(
      page.changed.map((message: MailMessageSummary): readonly [string, MailMessageSummary] => [message.id, message]),
    );
    expect(byId.get('m1')?.category).toBe(MailCategory.Promotions);
    expect(byId.get('m2')?.category).toBeUndefined();
  });

  it('lists a folder first, then reads only its history', async (): Promise<void> => {
    http
      .reply({ method: HttpMethod.Get, url: /\/profile$/, body: { historyId: '100' } })
      .reply({ method: HttpMethod.Get, url: /\/messages\?labelIds=INBOX/, body: { messages: [{ id: 'm1' }] } })
      .reply({
        method: HttpMethod.Get,
        url: /messages\/m1\?format=metadata/,
        body: metadataOf('m1', ['INBOX', 'UNREAD']),
      });
    const first: FolderSyncPage = await provider.syncFolder(inbox, undefined);
    expect(first).toMatchObject({ replacesAll: true, cursor: '100' });
    expect(first.changed[0]).toMatchObject({ isRead: false, preview: "It's ready", from: { name: 'Sam Rivera' } });

    http
      .reply({
        method: HttpMethod.Get,
        url: /\/history\?startHistoryId=100/,
        body: {
          historyId: '120',
          history: [
            { messagesAdded: [{ message: { id: 'm2' } }] },
            { labelsRemoved: [{ message: { id: 'm1' } }] },
            { messagesDeleted: [{ message: { id: 'm0' } }] },
          ],
        },
      })
      .reply({ method: HttpMethod.Get, url: /messages\/m2\?format=metadata/, body: metadataOf('m2', ['INBOX']) })
      .reply({ method: HttpMethod.Get, url: /messages\/m1\?format=metadata/, body: metadataOf('m1', ['ARCHIVE']) });
    const next: FolderSyncPage = await provider.syncFolder(inbox, first.cursor);
    expect(next.changed.map((message: MailMessageSummary): string => message.id)).toEqual(['m2']);
    expect([...next.removed].sort()).toEqual(['m0', 'm1']);
    expect(next.cursor).toBe('120');
  });

  it('carries on after the last record read when history has more pages than one sync reads', async (): Promise<void> => {
    http.reply({
      method: HttpMethod.Get,
      url: /\/history\?startHistoryId=100/,
      repeat: true,
      body: {
        historyId: '9000',
        nextPageToken: 'more',
        history: [{ id: '150', messagesDeleted: [{ message: { id: 'm0' } }] }],
      },
    });
    const page: FolderSyncPage = await provider.syncFolder(inbox, '100');
    expect(page).toMatchObject({ cursor: '150', hasMore: true });
  });

  it('lists Spam with includeSpamTrash, which messages.list otherwise leaves out', async (): Promise<void> => {
    http.reply({ method: HttpMethod.Get, url: /\/profile$/, body: { historyId: '100' } }).reply({
      method: HttpMethod.Get,
      url: /\/messages\?labelIds=SPAM&maxResults=50&includeSpamTrash=true$/,
      body: {},
    });
    await provider.syncFolder({ ...inbox, id: asFolderId('SPAM'), role: MailFolderRole.Junk }, undefined);
    expect(http.sent).toHaveLength(2);
  });

  it('treats a 403 userRateLimitExceeded as throttling', async (): Promise<void> => {
    http.reply({
      method: HttpMethod.Get,
      url: /\/history/,
      status: 403,
      body: { error: { code: 403, errors: [{ reason: 'userRateLimitExceeded' }] } },
    });
    await expect(provider.syncFolder(inbox, '1')).rejects.toBeInstanceOf(MailThrottledError);
  });

  it('starts a folder over when its history is too old', async (): Promise<void> => {
    http
      .reply({ method: HttpMethod.Get, url: /\/history/, status: 404 })
      .reply({ method: HttpMethod.Get, url: /\/profile$/, body: { historyId: '500' } })
      .reply({ method: HttpMethod.Get, url: /\/messages\?labelIds/, body: {} });
    await expect(provider.syncFolder(inbox, '1')).resolves.toMatchObject({ replacesAll: true, cursor: '500' });
  });

  it('reads the HTML part and the attachments of a whole message', async (): Promise<void> => {
    http.reply({
      method: HttpMethod.Get,
      url: /messages\/m1\?format=full/,
      body: {
        id: 'm1',
        threadId: 't1',
        payload: {
          mimeType: 'multipart/mixed',
          headers: [{ name: 'Cc', value: 'Grace <grace@example.com>' }],
          parts: [
            {
              mimeType: 'multipart/alternative',
              parts: [
                { mimeType: 'text/plain', body: { data: Buffer.from('Hi').toString('base64url') } },
                { mimeType: 'text/html', body: { data: Buffer.from('<p>Hi</p>').toString('base64url') } },
              ],
            },
            { mimeType: 'application/pdf', filename: 'report.pdf', body: { attachmentId: 'att-1', size: 300 } },
            {
              mimeType: 'image/png',
              headers: [{ name: 'Content-ID', value: '<logo@example.com>' }],
              body: { attachmentId: 'att-2', size: 40 },
            },
          ],
        },
      },
    });
    const summary: MailMessageSummary | undefined = (
      await (async (): Promise<FolderSyncPage> => {
        http
          .reply({ method: HttpMethod.Get, url: /\/profile$/, body: { historyId: '1' } })
          .reply({ method: HttpMethod.Get, url: /\/messages\?labelIds/, body: { messages: [{ id: 'm1' }] } })
          .reply({ method: HttpMethod.Get, url: /messages\/m1\?format=metadata/, body: metadataOf('m1', ['INBOX']) });
        return provider.syncFolder(inbox, undefined);
      })()
    ).changed[0];
    if (summary === undefined) {
      throw new Error('No summary.');
    }
    const fetched: FetchedMessage = await provider.getMessage(summary);
    expect(fetched.body).toEqual({ kind: 'html', content: '<p>Hi</p>' });
    expect(fetched.cc).toEqual([{ name: 'Grace', address: 'grace@example.com' }]);
    expect(fetched.attachments[0]).toMatchObject({ name: 'report.pdf', size: 300, isInline: false });
    expect(fetched.attachments[1]).toMatchObject({ isInline: true, contentId: 'logo@example.com' });
  });

  it('sends a reply in its thread, as a raw message', async (): Promise<void> => {
    http
      .reply({ method: HttpMethod.Get, url: /\/profile$/, body: { historyId: '1' } })
      .reply({ method: HttpMethod.Get, url: /\/messages\?labelIds/, body: { messages: [{ id: 'm1' }] } })
      .reply({ method: HttpMethod.Get, url: /messages\/m1\?format=metadata/, body: metadataOf('m1', ['INBOX']) });
    const original: MailMessageSummary | undefined = (await provider.syncFolder(inbox, undefined)).changed[0];
    if (original === undefined) {
      throw new Error('No message.');
    }
    http
      .reply({
        method: HttpMethod.Get,
        url: /messages\/m1\?format=full/,
        body: { id: 'm1', payload: { headers: [{ name: 'Message-ID', value: '<abc@mail.example>' }] } },
      })
      .reply({ method: HttpMethod.Post, url: /\/messages\/send$/, body: { id: 'sent-1' } });
    await provider.send(
      {
        accountId: account.id,
        mode: ComposeMode.Reply,
        original: original.id,
        to: [original.from],
        cc: [],
        bcc: [],
        subject: 'Re: Report',
        body: 'Thanks!',
      },
      original,
    );
    const sent: unknown = JSON.parse(http.sentTo(/send$/)[0]?.body ?? '{}');
    const raw: string =
      typeof sent === 'object' && sent !== null && 'raw' in sent && typeof sent.raw === 'string' ? sent.raw : '';
    const mime: string = Buffer.from(raw, 'base64url').toString('utf8');
    expect(mime).toContain('In-Reply-To: <abc@mail.example>');
    expect(mime).toContain('To: "Sam Rivera" <sam@example.com>');
    expect(sent).toMatchObject({ threadId: 'thread-m1' });
  });
});

describe('GmailMailProvider labels', (): void => {
  let http: ScriptedHttpClient;
  let provider: GmailMailProvider;
  const allMail: MailFolder = {
    ...inbox,
    id: asFolderId('orbit-all-mail'),
    name: 'All Mail',
    role: MailFolderRole.All,
  };

  beforeEach((): void => {
    http = new ScriptedHttpClient();
    provider = new GmailMailProvider(new GmailClient(http, new FixedTokens(), account.id), account, (): number => 0);
  });

  function summary(folderId: string): MailMessageSummary {
    return {
      accountId: account.id,
      id: asMessageId('m1'),
      folderId: asFolderId(folderId),
      threadId: asThreadId('thread-m1'),
      from: { name: 'Sam', address: 'sam@example.com' },
      to: [],
      subject: 'Report',
      preview: '',
      receivedAt: '2026-11-20T08:00:00.000Z',
      isRead: true,
      isFlagged: false,
      hasAttachments: false,
    };
  }

  function modifyBodies(): ReadonlyArray<unknown> {
    return http.sentTo(/modify$/).map((request: HttpRequest): unknown => JSON.parse(request.body ?? '{}'));
  }

  it('reports every folder a message is in, All Mail included', async (): Promise<void> => {
    http
      .reply({ method: HttpMethod.Get, url: /\/profile$/, body: { historyId: '1' } })
      .reply({ method: HttpMethod.Get, url: /\/messages\?labelIds=INBOX/, body: { messages: [{ id: 'm1' }] } })
      .reply({
        method: HttpMethod.Get,
        url: /messages\/m1\?format=metadata/,
        body: metadataOf('m1', ['INBOX', 'Label_1']),
      });

    const page: FolderSyncPage = await provider.syncFolder(inbox, undefined);

    expect(page.folderIdsOf?.get(asMessageId('m1'))).toEqual(['INBOX', 'Label_1', 'orbit-all-mail']);
  });

  it('lists All Mail with no label, leaving out Spam and Bin', async (): Promise<void> => {
    http
      .reply({ method: HttpMethod.Get, url: /\/profile$/, body: { historyId: '1' } })
      .reply({
        method: HttpMethod.Get,
        url: /\/messages\?maxResults=/,
        body: { messages: [{ id: 'm1' }, { id: 'm2' }] },
      })
      .reply({ method: HttpMethod.Get, url: /messages\/m1\?format=metadata/, body: metadataOf('m1', ['Label_1']) })
      .reply({ method: HttpMethod.Get, url: /messages\/m2\?format=metadata/, body: metadataOf('m2', ['SPAM']) });

    const page: FolderSyncPage = await provider.syncFolder(allMail, undefined);

    expect(page.changed.map((message: MailMessageSummary): string => message.id)).toEqual(['m1']);
    expect(http.sentTo(/\/messages\?/)[0]?.url).not.toContain('labelIds');
  });

  it('archives by taking only the Inbox label off', async (): Promise<void> => {
    http.reply({ method: HttpMethod.Post, url: /messages\/m1\/modify$/, body: {} });

    await provider.archive(summary('Label_1'));

    expect(modifyBodies()).toEqual([{ addLabelIds: [], removeLabelIds: ['INBOX'] }]);
  });

  it('moves by swapping one label for another, and never sends All Mail as a label', async (): Promise<void> => {
    http.reply({ method: HttpMethod.Post, url: /messages\/m1\/modify$/, body: {}, repeat: true });

    await provider.move(summary('INBOX'), asFolderId('Label_2'), asFolderId('Label_1'));
    await provider.move(summary('INBOX'), asFolderId('Label_2'), asFolderId('orbit-all-mail'));

    expect(modifyBodies()).toEqual([
      { addLabelIds: ['Label_2'], removeLabelIds: ['Label_1'] },
      { addLabelIds: ['Label_2'], removeLabelIds: [] },
    ]);
  });

  it('puts a label on and takes it off, but never All Mail', async (): Promise<void> => {
    http.reply({ method: HttpMethod.Post, url: /messages\/m1\/modify$/, body: {}, repeat: true });

    await provider.setLabel(summary('INBOX'), asFolderId('Label_1'), true);
    await provider.setLabel(summary('INBOX'), asFolderId('Label_1'), false);
    await provider.setLabel(summary('INBOX'), asFolderId('orbit-all-mail'), false);

    expect(modifyBodies()).toEqual([
      { addLabelIds: ['Label_1'], removeLabelIds: [] },
      { addLabelIds: [], removeLabelIds: ['Label_1'] },
    ]);
  });
});

describe('GmailMailProvider attachments', (): void => {
  let http: ScriptedHttpClient;
  let provider: GmailMailProvider;

  beforeEach((): void => {
    http = new ScriptedHttpClient();
    provider = new GmailMailProvider(new GmailClient(http, new FixedTokens(), account.id), account, (): number => 0);
  });

  const mail: OutgoingMail = {
    accountId: account.id,
    mode: ComposeMode.New,
    to: [{ name: 'Sam', address: 'sam@example.com' }],
    cc: [],
    bcc: [],
    subject: 'Files',
    body: 'Here they are',
  };

  it('sends a file inside the raw message', async (): Promise<void> => {
    http.reply({ method: HttpMethod.Post, url: /\/messages\/send$/, body: { id: 'sent-1' } });

    await provider.send(mail, undefined, [
      { name: 'notes.txt', contentType: 'text/plain', bytes: new TextEncoder().encode('Remember the milk') },
    ]);

    const sent: unknown = JSON.parse(http.sentTo(/send$/)[0]?.body ?? '{}');
    const raw: string =
      typeof sent === 'object' && sent !== null && 'raw' in sent && typeof sent.raw === 'string' ? sent.raw : '';
    const mime: string = Buffer.from(raw, 'base64url').toString('utf8');
    expect(mime).toContain('Content-Disposition: attachment; filename="notes.txt"');
    expect(mime).toContain(Buffer.from('Remember the milk').toString('base64'));
  });

  it('sends a large message through the upload endpoint', async (): Promise<void> => {
    http.reply({
      method: HttpMethod.Post,
      url: /\/upload\/gmail\/v1\/users\/me\/messages\/send\?uploadType=multipart$/,
      body: { id: 'sent-2' },
    });

    await provider.send(mail, undefined, [
      { name: 'big.bin', contentType: 'application/octet-stream', bytes: new Uint8Array(5 * 1024 * 1024) },
    ]);

    const request: HttpRequest | undefined = http.sent[0];
    expect(request?.url).toContain('/upload/gmail/v1/users/me/messages/send');
    expect(request?.headers['content-type']).toMatch(/^multipart\/related; boundary=orbit-/);
    expect(request?.body).toContain('Content-Type: message/rfc822');
    expect(request?.headers['authorization']).toBe('Bearer gmail-token');
  });
});

describe('GmailMailProvider drafts', (): void => {
  let http: ScriptedHttpClient;
  let provider: GmailMailProvider;
  const mail: OutgoingMail = {
    accountId: account.id,
    mode: ComposeMode.New,
    to: [],
    cc: [],
    bcc: [],
    subject: 'Plans',
    body: 'Second thoughts',
  };

  beforeEach((): void => {
    http = new ScriptedHttpClient();
    provider = new GmailMailProvider(new GmailClient(http, new FixedTokens(), account.id), account, (): number => 0);
  });

  it('replaces the same draft, found by its message', async (): Promise<void> => {
    http
      .reply({
        method: HttpMethod.Get,
        url: /\/drafts\?maxResults=100$/,
        body: { drafts: [{ id: 'r-other', message: { id: 'm9' } }], nextPageToken: 'p2' },
      })
      .reply({
        method: HttpMethod.Get,
        url: /\/drafts\?maxResults=100&pageToken=p2$/,
        body: { drafts: [{ id: 'r-1', message: { id: 'm1' } }] },
      })
      .reply({ method: HttpMethod.Put, url: /\/drafts\/r-1$/, body: { id: 'r-1', message: { id: 'm2' } } });

    await expect(provider.updateDraft(asMessageId('m1'), mail, undefined)).resolves.toBe('m2');

    expect(JSON.parse(http.sentTo(/drafts\/r-1$/)[0]?.body ?? '{}')).toMatchObject({ id: 'r-1' });
  });

  it('makes the draft again when it was deleted elsewhere', async (): Promise<void> => {
    http
      .reply({ method: HttpMethod.Get, url: /\/drafts\?maxResults=100$/, body: {} })
      .reply({ method: HttpMethod.Post, url: /\/drafts$/, body: { id: 'r-new', message: { id: 'm-new' } } });

    await expect(provider.updateDraft(asMessageId('m1'), mail, undefined)).resolves.toBe('m-new');
  });

  it('deletes a draft by its own id', async (): Promise<void> => {
    http
      .reply({
        method: HttpMethod.Get,
        url: /\/drafts\?maxResults=100$/,
        body: { drafts: [{ id: 'r-1', message: { id: 'm1' } }] },
      })
      .reply({ method: HttpMethod.Delete, url: /\/drafts\/r-1$/, status: 204, body: '' });

    await provider.deleteDraft(asMessageId('m1'));

    expect(http.sentTo(/drafts\/r-1$/)).toHaveLength(1);
  });
});

describe('GmailMailProvider older mail', (): void => {
  it('asks for mail before the oldest kept, then follows Gmail’s page tokens', async (): Promise<void> => {
    const http: ScriptedHttpClient = new ScriptedHttpClient();
    const provider: GmailMailProvider = new GmailMailProvider(
      new GmailClient(http, new FixedTokens(), account.id),
      account,
      (): number => 0,
    );
    http
      .reply({
        method: HttpMethod.Get,
        url: /\/messages\?labelIds=INBOX&maxResults=50&q=before%3A1794988800$/,
        body: { messages: [{ id: 'm1' }], nextPageToken: 't2' },
      })
      .reply({ method: HttpMethod.Get, url: /messages\/m1\?format=metadata/, body: metadataOf('m1', ['INBOX']) })
      .reply({ method: HttpMethod.Get, url: /\/messages\?labelIds=INBOX&maxResults=50&pageToken=t2$/, body: {} });

    const first: OlderPage = await provider.fetchOlder(inbox, undefined, '2026-11-18T08:00:00.000Z');
    const second: OlderPage = await provider.fetchOlder(inbox, first.cursor, undefined);

    expect(first.messages.map((message: MailMessageSummary): string => message.id)).toEqual(['m1']);
    expect(first.cursor).toBe('t2');
    expect(second).toMatchObject({ messages: [], cursor: undefined });
  });
});

describe('GmailMailProvider search', (): void => {
  it('asks Gmail with the words quoted, the filters as its operators and the folder as a label', async (): Promise<void> => {
    const http: ScriptedHttpClient = new ScriptedHttpClient();
    const provider: GmailMailProvider = new GmailMailProvider(
      new GmailClient(http, new FixedTokens(), account.id),
      account,
      (): number => 0,
    );
    http
      .reply({
        method: HttpMethod.Get,
        url: /\/messages\?labelIds=INBOX&maxResults=50&q=/,
        body: { messages: [{ id: 'm1' }] },
      })
      .reply({
        method: HttpMethod.Get,
        url: /messages\/m1\?format=metadata/,
        body: metadataOf('m1', ['INBOX', 'UNREAD']),
      });

    const hits: SearchHits = await provider.searchServer('report OR "x', { isUnread: true }, inbox, 50);

    const asked: URL = new URL(http.sent[0]?.url ?? '');
    expect(asked.searchParams.get('q')).toBe('"report" "OR" "x" is:unread');
    expect(hits.messages.map((message: MailMessageSummary): string => message.id)).toEqual(['m1']);
  });
});

describe('GmailMailProvider batches', (): void => {
  it('archives fifty messages in one request', async (): Promise<void> => {
    const http: ScriptedHttpClient = new ScriptedHttpClient();
    const provider: GmailMailProvider = new GmailMailProvider(
      new GmailClient(http, new FixedTokens(), account.id),
      account,
      (): number => 0,
    );
    http.reply({ method: HttpMethod.Post, url: /\/messages\/batchModify$/, status: 204, body: '' });
    const fifty: ReadonlyArray<MailMessageSummary> = Array.from(
      { length: 50 },
      (_unused: unknown, index: number): MailMessageSummary => ({
        accountId: account.id,
        id: asMessageId(`m${String(index)}`),
        folderId: asFolderId('INBOX'),
        threadId: asThreadId(`t${String(index)}`),
        from: { name: '', address: 'a@example.com' },
        to: [],
        subject: '',
        preview: '',
        receivedAt: '2026-11-20T08:00:00.000Z',
        isRead: true,
        isFlagged: false,
        hasAttachments: false,
      }),
    );

    const outcomes: ReadonlyArray<BatchOutcome> = await provider.archiveMany(fifty);

    expect(http.sent).toHaveLength(1);
    expect(JSON.parse(http.sent[0]?.body ?? '{}')).toMatchObject({ removeLabelIds: ['INBOX'] });
    expect(outcomes.every((outcome: BatchOutcome): boolean => outcome.newId !== undefined)).toBe(true);
  });
});
