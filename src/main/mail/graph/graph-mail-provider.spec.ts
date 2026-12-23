import { ItipMethod } from '@shared/calendar/ical/itip-method';
import { MailCategory } from '@shared/mail/mail-category';
import { AccountCapability } from '@shared/accounts/account-capability';
import type { Account } from '@shared/accounts/account';
import type { AccountId } from '@shared/accounts/account-id';
import { AccountProvider } from '@shared/accounts/account-provider';
import { ComposeMode } from '@shared/mail/compose-mode';
import type { MailFolder } from '@shared/mail/mail-folder';
import { MailFolderRole } from '@shared/mail/mail-folder-role';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import type { OutgoingMail } from '@shared/mail/outgoing-mail';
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
import type { CalendarMessage } from '../cross-part/calendar-message';
import { MailThrottledError } from '../errors/mail-throttled-error';
import type { FetchedMessage } from '../providers/fetched-message';
import type { FolderSyncPage } from '../providers/folder-sync-page';
import type { BatchOutcome } from '../providers/batch-outcome';
import { MailReport } from '../providers/mail-report';
import type { InlinePart } from '../providers/inline-part';
import type { OlderPage } from '../providers/older-page';
import type { SearchHits } from '../providers/search-hits';
import { GraphAttachmentUploader } from './graph-attachment-uploader';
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
  inferenceClassification: 'other',
};

describe('GraphMailProvider', (): void => {
  let http: ScriptedHttpClient;
  let provider: GraphMailProvider;

  beforeEach((): void => {
    http = new ScriptedHttpClient();
    const graph: GraphClient = new GraphClient(http, new FixedTokens(), account.id);
    provider = new GraphMailProvider(
      graph,
      account,
      (): number => Date.parse('2026-11-20T09:00:00Z'),
      new GraphAttachmentUploader(graph, http),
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
      'other:Receipts',
    ]);
    expect(folders[2]?.parentId).toBe('inbox-id');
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
      category: MailCategory.Other,
    });
    expect(decodeURIComponent(http.sent[0]?.url ?? '')).toContain('inferenceClassification');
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

  function answer(mode: ComposeMode, subject: string): OutgoingMail {
    return {
      accountId: account.id,
      mode,
      original: original.id,
      to: [{ name: 'Sam', address: 'sam@example.com' }],
      cc: [],
      bcc: [],
      subject,
      body: 'Thanks **Sam**, see [the plan](https://example.com/plan)',
    };
  }

  function draftReplies(action: string): void {
    http
      .reply({
        method: HttpMethod.Post,
        url: new RegExp(`AAMk-1/${action}$`),
        status: 201,
        body: {
          id: 'draft-1',
          body: { contentType: 'html', content: '<html><body><div>Quoted original</div></body></html>' },
        },
      })
      .reply({ method: HttpMethod.Patch, url: /messages\/draft-1$/, body: {} })
      .reply({ method: HttpMethod.Get, url: /messages\/draft-1\/attachments/, body: { value: copied } });
  }

  let copied: ReadonlyArray<Readonly<Record<string, string>>> = [];

  function patched(): unknown {
    const request: HttpRequest | undefined = http.sent.find(
      (sent: HttpRequest): boolean => sent.method === HttpMethod.Patch,
    );
    return JSON.parse(request?.body ?? '{}');
  }

  it('replies by making a draft, giving it the subject and HTML body, then sending it', async (): Promise<void> => {
    draftReplies('createReplyAll');
    http.reply({ method: HttpMethod.Post, url: /messages\/draft-1\/send$/, status: 202, body: '' });

    await provider.send(answer(ComposeMode.ReplyAll, 'Re: Hello (edited)'), original);

    expect(
      http.sent.map((request: HttpRequest): string => `${request.method} ${new URL(request.url).pathname}`),
    ).toEqual([
      'POST /v1.0/me/messages/AAMk-1/createReplyAll',
      'PATCH /v1.0/me/messages/draft-1',
      'GET /v1.0/me/messages/draft-1/attachments',
      'POST /v1.0/me/messages/draft-1/send',
    ]);
    expect(JSON.parse(http.sent[0]?.body ?? '')).toEqual({});
    expect(patched()).toMatchObject({
      subject: 'Re: Hello (edited)',
      body: { contentType: 'HTML' },
      toRecipients: [{ emailAddress: { name: 'Sam', address: 'sam@example.com' } }],
    });
    const html: string = JSON.stringify(patched());
    expect(html).toContain('<strong>Sam</strong>');
    expect(html).toContain('href=\\"https://example.com/plan\\"');
    // The compose window quoted the original; Microsoft's own quote would be a second one.
    expect(html).not.toContain('Quoted original');
    expect(html).not.toContain('comment');
  });

  it('forwards the same way, from a createForward draft', async (): Promise<void> => {
    draftReplies('createForward');
    http.reply({ method: HttpMethod.Post, url: /messages\/draft-1\/send$/, status: 202, body: '' });

    await provider.send(answer(ComposeMode.Forward, 'Fwd: Hello'), original);

    expect(patched()).toMatchObject({ subject: 'Fwd: Hello' });
    expect(http.sentTo(/draft-1\/send$/)).toHaveLength(1);
  });

  it('forwards only the files the user kept, in place of the ones Microsoft copied', async (): Promise<void> => {
    copied = [{ id: 'copied-1' }];
    draftReplies('createForward');
    http
      .reply({ method: HttpMethod.Delete, url: /draft-1\/attachments\/copied-1$/, status: 204, body: '' })
      .reply({ method: HttpMethod.Post, url: /draft-1\/attachments$/, status: 201, body: {} })
      .reply({ method: HttpMethod.Post, url: /messages\/draft-1\/send$/, status: 202, body: '' });

    await provider.send(answer(ComposeMode.Forward, 'Fwd: Hello'), original, [
      { name: 'kept.pdf', contentType: 'application/pdf', bytes: new Uint8Array([1]) },
    ]);

    expect(http.sentTo(/attachments\/copied-1$/)).toHaveLength(1);
    expect(http.sentTo(/draft-1\/attachments$/).map((request: HttpRequest): string => request.method)).toEqual([
      HttpMethod.Post,
    ]);
    copied = [];
  });

  it('deletes the draft when sending it fails, so no stray draft is left behind', async (): Promise<void> => {
    draftReplies('createReply');
    http
      .reply({ method: HttpMethod.Post, url: /messages\/draft-1\/send$/, status: 400, body: {} })
      .reply({ method: HttpMethod.Delete, url: /messages\/draft-1$/, status: 204, body: '' });

    await expect(provider.send(answer(ComposeMode.Reply, 'Re: Hello'), original)).rejects.toBeInstanceOf(
      UnexpectedResponseError,
    );

    expect(http.sent.filter((request: HttpRequest): boolean => request.method === HttpMethod.Delete)).toHaveLength(1);
  });

  it('saves a reply as a draft with its subject and HTML body, never as a plain comment', async (): Promise<void> => {
    draftReplies('createReply');

    await expect(provider.saveDraft(answer(ComposeMode.Reply, 'Re: Hello'), original)).resolves.toBe('draft-1');

    expect(patched()).toMatchObject({ subject: 'Re: Hello', body: { contentType: 'HTML' } });
    expect(http.sentTo(/send$/)).toHaveLength(0);
  });

  it('refuses a draft id from Graph that is not one', async (): Promise<void> => {
    http.reply({ method: HttpMethod.Post, url: /AAMk-1\/createReply$/, status: 201, body: { id: 'bad id\r\nX: 1' } });

    await expect(provider.saveDraft(answer(ComposeMode.Reply, 'Re: Hello'), original)).rejects.toThrow();

    expect(http.sent).toHaveLength(1);
  });

  it('updates a draft in place, and makes it again when it is gone', async (): Promise<void> => {
    http
      .reply({ method: HttpMethod.Patch, url: /messages\/draft-1$/, body: {} })
      .reply({ method: HttpMethod.Get, url: /messages\/draft-1\/attachments/, body: { value: [] } });

    await expect(
      provider.updateDraft(asMessageId('draft-1'), answer(ComposeMode.New, 'Plans'), undefined),
    ).resolves.toBe('draft-1');

    http
      .reply({ method: HttpMethod.Patch, url: /messages\/gone$/, status: 404, body: {} })
      .reply({ method: HttpMethod.Post, url: /\/me\/messages$/, status: 201, body: { id: 'draft-2' } });
    await expect(provider.updateDraft(asMessageId('gone'), answer(ComposeMode.New, 'Plans'), undefined)).resolves.toBe(
      'draft-2',
    );
  });

  it('fetches older mail before the oldest kept, then follows Graph’s next link', async (): Promise<void> => {
    http
      .reply({
        method: HttpMethod.Get,
        url: /mailFolders\/inbox-id\/messages\?.*orderby=receivedDateTime desc.*filter=receivedDateTime%20lt%202026-11-01/,
        body: { value: [message], '@odata.nextLink': 'https://graph.microsoft.com/v1.0/me/next-page' },
      })
      .reply({ method: HttpMethod.Get, url: 'https://graph.microsoft.com/v1.0/me/next-page', body: { value: [] } });

    const first: OlderPage = await provider.fetchOlder(inbox(), undefined, '2026-11-01T00:00:00.000Z');
    const second: OlderPage = await provider.fetchOlder(inbox(), first.cursor, undefined);

    expect(first.messages.map((summary: MailMessageSummary): string => summary.id)).toEqual(['AAMk-1']);
    expect(second.cursor).toBeUndefined();
  });

  it('never follows an older-mail link away from Graph', async (): Promise<void> => {
    await expect(provider.fetchOlder(inbox(), 'https://attacker.example/steal', undefined)).rejects.toThrow();

    expect(http.sent).toHaveLength(0);
  });

  it('searches with KQL phrases, and applies the filters Graph can’t search by', async (): Promise<void> => {
    http.reply({
      method: HttpMethod.Get,
      url: /\/me\/messages\?\$search=/,
      body: { value: [message, { ...message, id: 'AAMk-2', isRead: true }] },
    });

    const hits: SearchHits = await provider.searchServer('budget', { isUnread: true }, undefined, 50);

    const asked: URL = new URL(http.sent[0]?.url ?? '');
    expect(asked.searchParams.get('$search')).toBe('"\\"budget\\""');
    expect(hits.messages.map((summary: MailMessageSummary): string => summary.id)).toEqual(['AAMk-1']);
  });

  it('reports phishing to Microsoft, and still moves a message it takes no report of', async (): Promise<void> => {
    http.reply({
      method: HttpMethod.Post,
      url: /\/\$batch$/,
      body: {
        responses: [
          { id: '0', status: 200, body: { id: 'reported-0' } },
          { id: '1', status: 400, body: {} },
        ],
      },
    });
    http.reply({
      method: HttpMethod.Post,
      url: /\/\$batch$/,
      body: { responses: [{ id: '0', status: 201, body: { id: 'moved-1' } }] },
    });

    const outcomes: ReadonlyArray<BatchOutcome> = await provider.reportMany(
      ['AAMk-0', 'AAMk-1'].map((id: string): MailMessageSummary => ({ ...summaryOf(message), id: asMessageId(id) })),
      MailReport.Phishing,
      asFolderId('junk-id'),
    );

    expect(outcomes.map((outcome: BatchOutcome): string | undefined => outcome.newId)).toEqual([
      'reported-0',
      'moved-1',
    ]);
    const [reported, moved]: ReadonlyArray<HttpRequest> = http.sentTo(/\$batch$/);
    expect(reported?.body).toContain('/reportMessage');
    expect(reported?.body).toContain('{"IsMessageMoveRequested":true,"ReportAction":"phish"}');
    expect(moved?.body).toContain('"destinationId":"junk-id"');
  });

  it('moves fifty messages in batches of twenty, noting the ones Graph refused', async (): Promise<void> => {
    http.reply({
      method: HttpMethod.Post,
      url: /\/\$batch$/,
      repeat: true,
      body: {
        responses: Array.from({ length: 20 }, (_unused: unknown, index: number): unknown => ({
          id: String(index),
          status: index === 3 ? 403 : 201,
          body: { id: `moved-${String(index)}` },
        })),
      },
    });
    const fifty: ReadonlyArray<MailMessageSummary> = Array.from(
      { length: 50 },
      (_unused: unknown, index: number): MailMessageSummary => ({
        ...summaryOf(message),
        id: asMessageId(`AAMk-${String(index)}`),
      }),
    );

    const outcomes: ReadonlyArray<BatchOutcome> = await provider.archiveMany(fifty);

    expect(http.sentTo(/\$batch$/)).toHaveLength(3);
    const first: unknown = JSON.parse(http.sent[0]?.body ?? '{}');
    expect(first).toHaveProperty('requests.0', {
      id: '0',
      method: 'POST',
      url: '/me/messages/AAMk-0/move',
      body: { destinationId: 'archive' },
      headers: { 'Content-Type': 'application/json' },
    });
    expect(outcomes.filter((outcome: BatchOutcome): boolean => outcome.newId === undefined)).toHaveLength(3);
  });

  it('lists folders at every level, each under its parent', async (): Promise<void> => {
    http
      .reply({ method: HttpMethod.Get, url: /mailFolders\/[a-z]+\?\$select=id$/, status: 404, repeat: true })
      .reply({
        method: HttpMethod.Get,
        url: /mailFolders\?\$top/,
        body: { value: [{ id: 'projects-id', displayName: 'Projects', childFolderCount: 1 }] },
      })
      .reply({
        method: HttpMethod.Get,
        url: /projects-id\/childFolders/,
        body: { value: [{ id: 'orbit-id', displayName: 'Orbit', childFolderCount: 1 }] },
      })
      .reply({
        method: HttpMethod.Get,
        url: /orbit-id\/childFolders/,
        body: { value: [{ id: 'releases-id', displayName: 'Releases', childFolderCount: 0 }] },
      });

    const folders: ReadonlyArray<MailFolder> = await provider.listFolders();

    expect(folders.map((folder: MailFolder): string => `${folder.name}<${folder.parentId ?? ''}`)).toEqual([
      'Projects<',
      'Orbit<projects-id',
      'Releases<orbit-id',
    ]);
  });

  it('makes, renames, moves and deletes folders', async (): Promise<void> => {
    const projects: MailFolder = {
      ...inbox(),
      id: asFolderId('projects-id'),
      name: 'Projects',
      role: MailFolderRole.Other,
    };
    http
      .reply({ method: HttpMethod.Post, url: /projects-id\/childFolders$/, body: { id: 'new-id' } })
      .reply({ method: HttpMethod.Patch, url: /mailFolders\/projects-id$/, status: 200, body: {} })
      .reply({ method: HttpMethod.Post, url: /projects-id\/move$/, body: { id: 'projects-id' } })
      .reply({ method: HttpMethod.Delete, url: /mailFolders\/projects-id$/, status: 204, body: '' });

    await provider.createFolder('Orbit', projects);
    await provider.renameFolder(projects, 'Work');
    await provider.moveFolder(projects, undefined);
    await provider.deleteFolder(projects);

    expect(JSON.parse(http.sent[0]?.body ?? '{}')).toEqual({ displayName: 'Orbit' });
    expect(JSON.parse(http.sent[1]?.body ?? '{}')).toEqual({ displayName: 'Work' });
    expect(JSON.parse(http.sent[2]?.body ?? '{}')).toEqual({ destinationId: 'msgfolderroot' });
    expect(http.sent[3]?.method).toBe(HttpMethod.Delete);
  });

  it('lists a message’s own pictures with their bytes in one request', async (): Promise<void> => {
    http.reply({
      method: HttpMethod.Get,
      url: /messages\/AAMk-1\/attachments\?\$filter=isInline/,
      body: {
        value: [
          { id: 'a1', contentId: '<logo@acme>', size: 4, contentBytes: Buffer.from('abcd').toString('base64') },
          { id: 'a2', contentId: null, size: 4, contentBytes: 'AAAA' },
          { id: 'a3', contentId: 'huge@acme', size: 50_000_000, contentBytes: 'AAAA' },
        ],
      },
    });

    const parts: ReadonlyArray<InlinePart> = await provider.inlineParts(summaryOf(message), []);

    expect(parts.map((part: InlinePart): string => part.contentId)).toEqual(['logo@acme']);
    expect(http.sent).toHaveLength(1);
  });

  it('reads a newsletter’s List-Unsubscribe header from its internet headers', async (): Promise<void> => {
    http.reply({
      method: HttpMethod.Get,
      url: /messages\/AAMk-1\?\$select=.*internetMessageHeaders/,
      body: {
        ...message,
        body: { contentType: 'html', content: '<p>News</p>' },
        internetMessageHeaders: [
          { name: 'List-Unsubscribe', value: '<https://news.example/u>, <javascript:alert(1)>' },
          { name: 'List-Unsubscribe-Post', value: 'List-Unsubscribe=One-Click' },
        ],
      },
    });

    const fetched: FetchedMessage = await provider.getMessage(summaryOf(message));

    expect(fetched.unsubscribe).toEqual({ web: 'https://news.example/u', isOneClick: true });
  });

  it('has Exchange hold a message sent later, and finds it in the Outbox to cancel', async (): Promise<void> => {
    http
      .reply({ method: HttpMethod.Post, url: /\/me\/messages$/, body: { id: 'draft-1' } })
      .reply({ method: HttpMethod.Patch, url: /\/me\/messages\/draft-1$/, status: 200, body: {} })
      .reply({ method: HttpMethod.Post, url: /draft-1\/send$/, status: 202, body: '' })
      .reply({
        method: HttpMethod.Get,
        url: /mailFolders\/outbox\/messages\?\$filter=/,
        body: { value: [{ id: 'out-1' }] },
      })
      .reply({ method: HttpMethod.Delete, url: /\/me\/messages\/out-1$/, status: 204, body: '' });

    await provider.scheduleSend(
      {
        accountId: account.id,
        mode: ComposeMode.New,
        to: [{ name: '', address: 'ada@example.com' }],
        cc: [],
        bcc: [],
        subject: 'Later',
        body: 'Hi',
        sendAt: '2026-11-21T08:00:00.000Z',
      },
      undefined,
      [],
      '6f1c2d3e-0000-4000-8000-000000000001',
    );
    const cancelled: boolean = await provider.cancelScheduledSend('6f1c2d3e-0000-4000-8000-000000000001');

    const patched: string = http.sent[1]?.body ?? '';
    expect(patched).toContain('"id":"SystemTime 0x3FEF","value":"2026-11-21T08:00:00.000Z"');
    expect(patched).toContain('OrbitScheduleId","value":"6f1c2d3e-0000-4000-8000-000000000001"');
    expect(decodeURIComponent(http.sent[3]?.url ?? '')).toContain("ep/value eq '6f1c2d3e-0000-4000-8000-000000000001'");
    expect(cancelled).toBe(true);
  });

  it('puts a folder id in a path only escaped', async (): Promise<void> => {
    const odd: MailFolder = { ...inbox(), id: asFolderId('a/../b?x=1'), role: MailFolderRole.Other };
    http.reply({ method: HttpMethod.Patch, url: /mailFolders\/a%2F\.\.%2Fb%3Fx%3D1$/, status: 200, body: {} });

    await provider.renameFolder(odd, 'Safe');

    expect(http.sent[0]?.url).toContain('/mailFolders/a%2F..%2Fb%3Fx%3D1');
  });

  describe('sending an invitation', (): void => {
    const ics: string =
      'BEGIN:VCALENDAR\r\nMETHOD:REQUEST\r\nBEGIN:VEVENT\r\nSUMMARY:Café\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n';

    function invitation(method: ItipMethod): CalendarMessage {
      return {
        to: [{ name: 'Sam', address: 'sam@example.com' }],
        method,
        subject: 'Invitation: Café catch-up',
        text: 'Ada invited you.',
        ics,
      };
    }

    function sentMime(request: HttpRequest | undefined): string {
      return Buffer.from(request?.body ?? '', 'base64').toString('utf8');
    }

    // The calendar part's text: the base64 lines after its headers, up to the next boundary.
    function calendarPart(mime: string): string {
      const start: number = mime.indexOf('Content-Type: text/calendar');
      const body: string = mime.slice(mime.indexOf('\r\n\r\n', start) + 4);
      return Buffer.from(body.slice(0, body.indexOf('\r\n--')).replace(/\r\n/g, ''), 'base64').toString('utf8');
    }

    it('sends it as a MIME message with the calendar as an alternative, not a file', async (): Promise<void> => {
      http.reply({ method: HttpMethod.Post, url: /\/me\/sendMail$/, status: 202, body: '' });

      await provider.sendCalendarMessage(invitation(ItipMethod.Request));

      expect(http.sent).toHaveLength(1);
      const request: HttpRequest | undefined = http.sent[0];
      expect(request?.headers['content-type']).toBe('text/plain');
      expect(request?.body).toMatch(/^[A-Za-z0-9+/]+=*$/);
      const mime: string = sentMime(request);
      expect(mime).not.toMatch(/[^\r]\n/);
      expect(mime).toContain('From: "Ada" <ada@outlook.example>\r\n');
      expect(mime).toContain('To: "Sam" <sam@example.com>\r\n');
      expect(mime).toMatch(/\r\nSubject: =\?UTF-8\?B\?[A-Za-z0-9+/=]+\?=/);
      expect(mime).toMatch(/\r\nMessage-ID: <[0-9a-f]{32}@outlook\.example>\r\n/);
      expect(mime).toContain('\r\nDate: Fri, 20 Nov 2026 09:00:00 GMT\r\n');
      expect(mime).toContain('\r\nMIME-Version: 1.0\r\n');
      expect(mime).toMatch(/\r\nContent-Type: multipart\/alternative; boundary="orbit-[0-9a-f]{24}"\r\n/);
      expect(mime).toContain('Content-Type: text/plain; charset="UTF-8"');
      expect(mime).toContain('Content-Type: text/html; charset="UTF-8"');
      expect(mime).toContain('Content-Type: text/calendar; method=REQUEST; charset="UTF-8"');
      expect(mime).not.toContain('Content-Disposition: attachment');
      expect(calendarPart(mime)).toBe(ics);
    });

    it.each([ItipMethod.Reply, ItipMethod.Cancel])(
      'names the %s method on the calendar part',
      async (method: ItipMethod): Promise<void> => {
        http.reply({ method: HttpMethod.Post, url: /\/me\/sendMail$/, status: 202, body: '' });

        await provider.sendCalendarMessage(invitation(method));

        const mime: string = sentMime(http.sent[0]);
        expect(mime).toContain(`Content-Type: text/calendar; method=${method}; charset="UTF-8"`);
        expect(calendarPart(mime)).toBe(ics);
      },
    );

    it('sends it as a file, with a warning, when Graph refuses the MIME message', async (): Promise<void> => {
      const warnings: Array<string> = [];
      const graph: GraphClient = new GraphClient(http, new FixedTokens(), account.id);
      const warned: GraphMailProvider = new GraphMailProvider(
        graph,
        account,
        (): number => Date.parse('2026-11-20T09:00:00Z'),
        new GraphAttachmentUploader(graph, http),
        (text: string): void => {
          warnings.push(text);
        },
      );
      http
        .reply({ method: HttpMethod.Post, url: /\/me\/sendMail$/, status: 400, body: { error: { code: 'x' } } })
        .reply({ method: HttpMethod.Post, url: /\/me\/sendMail$/, status: 202, body: '' });

      await warned.sendCalendarMessage(invitation(ItipMethod.Reply));

      expect(http.sent).toHaveLength(2);
      expect(http.sent[1]?.headers['content-type']).toBe('application/json');
      expect(JSON.parse(http.sent[1]?.body ?? '{}')).toMatchObject({
        message: {
          attachments: [{ name: 'reply.ics', contentType: 'text/calendar; method=REPLY; charset=UTF-8' }],
        },
        saveToSentItems: true,
      });
      expect(warnings).toEqual([expect.stringContaining('400')]);
    });

    it('does not send it again when Graph is busy', async (): Promise<void> => {
      http.reply({ method: HttpMethod.Post, url: /\/me\/sendMail$/, status: 429, body: '' });

      await expect(provider.sendCalendarMessage(invitation(ItipMethod.Request))).rejects.toBeInstanceOf(
        MailThrottledError,
      );
      expect(http.sent).toHaveLength(1);
    });
  });
});

function summaryOf(dto: Readonly<Record<string, unknown>>): MailMessageSummary {
  return {
    accountId: account.id,
    id: asMessageId(typeof dto['id'] === 'string' ? dto['id'] : 'x'),
    folderId: asFolderId('inbox-id'),
    threadId: asThreadId('conv-1'),
    from: { name: 'Sam', address: 'sam@example.com' },
    to: [],
    subject: 'Hello',
    preview: '',
    receivedAt: '2026-11-20T08:00:00.000Z',
    isRead: false,
    isFlagged: false,
    hasAttachments: false,
  };
}
