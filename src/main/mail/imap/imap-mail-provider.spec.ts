import type { Account } from '@shared/accounts/account';
import { AccountCapability } from '@shared/accounts/account-capability';
import { AccountProvider } from '@shared/accounts/account-provider';
import { ComposeMode } from '@shared/mail/compose-mode';
import { MailBodyKind } from '@shared/mail/mail-body-kind';
import type { MailAttachment } from '@shared/mail/mail-attachment';
import type { MailFolder } from '@shared/mail/mail-folder';
import { MailFolderRole } from '@shared/mail/mail-folder-role';
import type { MailMessageId } from '@shared/mail/mail-message-id';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import type { OutgoingMail } from '@shared/mail/outgoing-mail';
import { beforeEach, describe, expect, it } from 'vitest';

import { NetworkError } from '../../net/network-error';
import { asAccountId } from '../../testing/as-account-id';
import { FakeImapSession } from '../../testing/fake-imap-session';
import { RecordingSmtpSender } from '../../testing/recording-smtp-sender';
import { MailNotFoundError } from '../errors/mail-not-found-error';
import { MailUnsupportedError } from '../errors/mail-unsupported-error';
import type { AttachmentContent } from '../providers/attachment-content';
import type { BatchOutcome } from '../providers/batch-outcome';
import { MailReport } from '../providers/mail-report';
import type { FetchedMessage } from '../providers/fetched-message';
import type { FolderSyncPage } from '../providers/folder-sync-page';
import type { InlinePart } from '../providers/inline-part';
import type { OlderPage } from '../providers/older-page';
import { imapFolderId, imapMessageAddress } from './imap-ids';
import { ImapMailProvider } from './imap-mail-provider';

const account: Account = {
  id: asAccountId('account-imap'),
  provider: AccountProvider.Imap,
  email: 'ada@example.com',
  displayName: 'Ada',
  capabilities: [AccountCapability.Mail],
};

const original: string = [
  'From: Grace <grace@example.org>',
  'To: ada@example.com',
  'Subject: Lunch?',
  'Message-ID: <lunch-1@example.org>',
  'Content-Type: text/plain; charset=utf-8',
  '',
  'Shall we have lunch on Friday?',
  '',
].join('\r\n');

const answer: string = [
  'From: Ada <ada@example.com>',
  'To: grace@example.org',
  'Subject: Re: Lunch?',
  'Message-ID: <lunch-2@example.com>',
  'In-Reply-To: <lunch-1@example.org>',
  'References: <lunch-1@example.org>',
  'Content-Type: text/plain; charset=utf-8',
  '',
  'Yes please.',
  '',
].join('\r\n');

const withPicture: string = [
  'From: Grace <grace@example.org>',
  'To: ada@example.com',
  'Subject: The plan',
  'Message-ID: <plan@example.org>',
  'MIME-Version: 1.0',
  'Content-Type: multipart/mixed; boundary="outer"',
  '',
  '--outer',
  'Content-Type: multipart/related; boundary="inner"',
  '',
  '--inner',
  'Content-Type: text/html; charset=utf-8',
  '',
  '<p>See <img src="cid:logo@x"></p>',
  '--inner',
  'Content-Type: image/png',
  'Content-ID: <logo@x>',
  'Content-Transfer-Encoding: base64',
  '',
  'iVBORw0KGgo=',
  '--inner--',
  '--outer',
  'Content-Type: text/plain; name="plan.txt"',
  'Content-Disposition: attachment; filename="plan.txt"',
  '',
  'Step one.',
  '--outer--',
  '',
].join('\r\n');

describe('ImapMailProvider', (): void => {
  let session: FakeImapSession;
  let smtp: RecordingSmtpSender;
  let provider: ImapMailProvider;
  let now: number;
  let inboxChanges: number;

  beforeEach((): void => {
    session = new FakeImapSession();
    session.addMailbox('INBOX', '\\Inbox');
    session.addMailbox('Sent Messages', '\\Sent');
    session.addMailbox('Drafts', '\\Drafts');
    session.addMailbox('Deleted Messages', '\\Trash');
    session.addMailbox('Projects');
    session.addMailbox('Projects/Orbit');
    session.addMailbox('[Gmail]', undefined, true);
    session.addMailbox('All Mail', '\\All');
    smtp = new RecordingSmtpSender();
    now = Date.UTC(2026, 10, 23, 12);
    inboxChanges = 0;
    provider = new ImapMailProvider(
      account,
      async (): Promise<{ session: FakeImapSession; smtp: RecordingSmtpSender }> => Promise.resolve({ session, smtp }),
      (): number => now,
      (): void => {
        inboxChanges++;
      },
    );
  });

  async function folder(role: MailFolderRole, name?: string): Promise<MailFolder> {
    const found: MailFolder | undefined = (await provider.listFolders()).find(
      (each: MailFolder): boolean => each.role === role && (name === undefined || each.name === name),
    );
    if (found === undefined) {
      throw new Error(`No ${role} folder.`);
    }
    return found;
  }

  async function inboxMessages(): Promise<ReadonlyArray<MailMessageSummary>> {
    return (await provider.syncFolder(await folder(MailFolderRole.Inbox), undefined)).changed;
  }

  function outgoing(overrides: Partial<OutgoingMail> = {}): OutgoingMail {
    return {
      accountId: account.id,
      mode: ComposeMode.New,
      to: [{ name: 'Grace', address: 'grace@example.org' }],
      cc: [],
      bcc: [{ name: '', address: 'secret@example.net' }],
      subject: 'Hello',
      body: 'Hi **Grace**',
      ...overrides,
    };
  }

  it('lists folders by their special use, nested, without views of other folders or containers', async (): Promise<void> => {
    const folders: ReadonlyArray<MailFolder> = await provider.listFolders();
    expect(folders.map((each: MailFolder): string => `${each.name}:${each.role}`)).toEqual([
      'Inbox:inbox',
      'Sent Messages:sent',
      'Drafts:drafts',
      'Deleted Messages:trash',
      'Projects:other',
      'Orbit:other',
    ]);
    expect(folders[5]?.parentId).toBe(imapFolderId('Projects'));
  });

  it('lists a folder once, then only asks its state while nothing changes', async (): Promise<void> => {
    session.deliver('INBOX', original);
    const inbox: MailFolder = await folder(MailFolderRole.Inbox);
    const first: FolderSyncPage = await provider.syncFolder(inbox, undefined);
    expect(first).toMatchObject({ replacesAll: true, hasMore: false });
    expect(first.changed.map((message: MailMessageSummary): string => message.subject)).toEqual(['Lunch?']);
    expect(first.changed[0]?.preview).toBe('Shall we have lunch on Friday?');
    session.commands.length = 0;
    const second: FolderSyncPage = await provider.syncFolder(inbox, first.cursor);
    expect(second.changed).toEqual([]);
    expect(session.commands).toEqual(['STATUS INBOX']);
    session.deliver('INBOX', answer);
    const third: FolderSyncPage = await provider.syncFolder(inbox, second.cursor);
    expect(third.changed).toHaveLength(2);
  });

  it('threads a reply with the message it answers', async (): Promise<void> => {
    session.deliver('INBOX', original);
    session.deliver('INBOX', answer);
    const [reply, first] = await inboxMessages();
    expect(reply?.threadId).toBe(first?.threadId);
  });

  it('reads a message’s body, files and pictures from one download', async (): Promise<void> => {
    session.deliver('INBOX', withPicture);
    const [summary] = await inboxMessages();
    if (summary === undefined) {
      throw new Error('No message.');
    }
    session.commands.length = 0;
    const fetched: FetchedMessage = await provider.getMessage(summary);
    expect(fetched.body).toMatchObject({ kind: MailBodyKind.Html });
    const file: MailAttachment | undefined = fetched.attachments.find(
      (each: MailAttachment): boolean => each.name === 'plan.txt',
    );
    if (file === undefined) {
      throw new Error('No file.');
    }
    const content: AttachmentContent = await provider.getAttachment(summary.id, file.id);
    expect(Buffer.from(content.bytes).toString('utf8')).toBe('Step one.');
    const pictures: ReadonlyArray<InlinePart> = await provider.inlineParts(summary, fetched.attachments);
    expect(pictures.map((part: InlinePart): string => part.contentId)).toEqual(['logo@x']);
    expect(session.commands.filter((command: string): boolean => command.endsWith('BODY[]'))).toHaveLength(1);
  });

  it('won’t open a message larger than 30 MB', async (): Promise<void> => {
    session.deliver('INBOX', `Subject: Huge\r\n\r\n${'x'.repeat(31 * 1024 * 1024)}`);
    const [summary] = await inboxMessages();
    if (summary === undefined) {
      throw new Error('No message.');
    }
    await expect(provider.getMessage(summary)).rejects.toBeInstanceOf(MailNotFoundError);
  });

  it('won’t touch a message once its mailbox is renumbered, as the UID could mean another', async (): Promise<void> => {
    session.deliver('INBOX', original);
    const [summary] = await inboxMessages();
    if (summary === undefined) {
      throw new Error('No message.');
    }
    session.resetValidity('INBOX');
    now += 120_000;
    await expect(provider.getMessage(summary)).rejects.toBeInstanceOf(MailNotFoundError);
    await provider.deletePermanently(summary);
    expect(session.uidsIn('INBOX')).toHaveLength(1);
  });

  it('sends Bcc in the envelope only, and keeps a copy with it in Sent', async (): Promise<void> => {
    await provider.send(outgoing(), undefined);
    expect(smtp.sent).toHaveLength(1);
    expect(smtp.sent[0]?.to).toEqual(['grace@example.org', 'secret@example.net']);
    expect(smtp.sent[0]?.raw).not.toContain('secret@example.net');
    expect(smtp.sent[0]?.raw).toMatch(/^Message-ID: <[0-9a-f]{32}@example\.com>/m);
    expect(session.appended[0]).toMatchObject({ path: 'Sent Messages', flags: ['\\Seen'] });
    expect(session.appended[0]?.raw).toContain('Bcc: secret@example.net');
  });

  it('threads a reply with the original’s Message-ID', async (): Promise<void> => {
    session.deliver('INBOX', original);
    const [summary] = await inboxMessages();
    await provider.send(outgoing({ mode: ComposeMode.Reply, original: summary?.id, subject: 'Re: Lunch?' }), summary);
    expect(smtp.sent[0]?.raw).toContain('In-Reply-To: <lunch-1@example.org>');
    expect(smtp.sent[0]?.raw).toContain('References: <lunch-1@example.org>');
  });

  it('counts a message sent even when its Sent copy can’t be kept', async (): Promise<void> => {
    session.append = async (): Promise<never> => Promise.reject(new NetworkError('Gone.', false));
    await expect(provider.send(outgoing(), undefined)).resolves.toBeUndefined();
    expect(smtp.sent).toHaveLength(1);
  });

  it('keeps one draft as it is saved again and again', async (): Promise<void> => {
    const first: MailMessageId = await provider.saveDraft(outgoing(), undefined);
    const second: MailMessageId = await provider.updateDraft(first, outgoing({ subject: 'Hello again' }), undefined);
    expect(session.uidsIn('Drafts')).toEqual([imapMessageAddress(second).uid]);
    expect(
      session.appended.map((each: { readonly flags: ReadonlyArray<string> }): ReadonlyArray<string> => each.flags),
    ).toEqual([
      ['\\Draft', '\\Seen'],
      ['\\Draft', '\\Seen'],
    ]);
  });

  it('finds a draft by its Message-ID on a server that doesn’t say its UID', async (): Promise<void> => {
    session.hasUidPlus = false;
    const id: MailMessageId = await provider.saveDraft(outgoing(), undefined);
    expect(session.uidsIn('Drafts')).toEqual([imapMessageAddress(id).uid]);
  });

  it('moves many messages with one command per folder, knowing their new ids', async (): Promise<void> => {
    session.deliver('INBOX', original);
    session.deliver('INBOX', answer);
    const messages: ReadonlyArray<MailMessageSummary> = await inboxMessages();
    session.commands.length = 0;
    const outcomes: ReadonlyArray<BatchOutcome> = await provider.moveMany(messages, imapFolderId('Projects'));
    expect(session.commands.filter((command: string): boolean => command.startsWith('MOVE'))).toEqual([
      'MOVE INBOX 2,1 Projects',
    ]);
    const moved: ReadonlyArray<MailMessageId | undefined> = outcomes.map(
      (outcome: BatchOutcome): MailMessageId | undefined => outcome.newId,
    );
    expect(
      moved.map((id: MailMessageId | undefined): string => (id === undefined ? '' : imapMessageAddress(id).path)),
    ).toEqual(['Projects', 'Projects']);
  });

  it('marks a message reported as phishing for the server’s filter, then moves it to Junk', async (): Promise<void> => {
    session.addMailbox('Spam', '\\Junk');
    session.deliver('INBOX', original, ['$NotJunk']);
    const messages: ReadonlyArray<MailMessageSummary> = await inboxMessages();

    const outcomes: ReadonlyArray<BatchOutcome> = await provider.reportMany(
      messages,
      MailReport.Phishing,
      imapFolderId('Spam'),
    );

    expect(outcomes.every((outcome: BatchOutcome): boolean => outcome.newId !== undefined)).toBe(true);
    const [uid] = session.uidsIn('Spam');
    expect([...(session.flagsOf('Spam', uid ?? 0) ?? [])].sort()).toEqual(['$Junk', '$Phishing']);
  });

  it('takes the junk marks off a message that isn’t junk', async (): Promise<void> => {
    session.addMailbox('Spam', '\\Junk');
    session.deliver('INBOX', original);
    await provider.reportMany(await inboxMessages(), MailReport.Phishing, imapFolderId('Spam'));
    const [id] = session.uidsIn('Spam');
    const spam: MailFolder | undefined = (await provider.listFolders()).find(
      (folder: MailFolder): boolean => folder.id === imapFolderId('Spam'),
    );
    if (spam === undefined) {
      throw new Error('No Spam.');
    }

    await provider.reportMany(
      (await provider.syncFolder(spam, undefined)).changed,
      MailReport.NotJunk,
      imapFolderId('INBOX'),
    );

    expect(id).toBeDefined();
    const [uid] = session.uidsIn('INBOX');
    expect([...(session.flagsOf('INBOX', uid ?? 0) ?? [])]).toEqual(['$NotJunk']);
  });

  it('makes an Archive folder the first time one is needed', async (): Promise<void> => {
    session.deliver('INBOX', original);
    const [summary] = await inboxMessages();
    if (summary === undefined) {
      throw new Error('No message.');
    }
    const archived: MailMessageId = await provider.archive(summary);
    expect(session.commands).toContain('CREATE Archive');
    expect(imapMessageAddress(archived).path).toBe('Archive');
  });

  it('marks read and flags with IMAP flags', async (): Promise<void> => {
    session.deliver('INBOX', original);
    const [summary] = await inboxMessages();
    if (summary === undefined) {
      throw new Error('No message.');
    }
    await provider.setRead(summary, true);
    await provider.setFlagged(summary, true);
    expect([...(session.flagsOf('INBOX', 1) ?? [])]).toEqual(['\\Seen', '\\Flagged']);
  });

  it('refuses a folder name with the server’s separator in it', async (): Promise<void> => {
    await expect(provider.createFolder('a/b', undefined)).rejects.toBeInstanceOf(MailUnsupportedError);
    await provider.createFolder('Receipts', await folder(MailFolderRole.Other, 'Projects'));
    expect(session.commands).toContain('CREATE Projects/Receipts');
  });

  it('deletes the folders inside a folder first', async (): Promise<void> => {
    await provider.deleteFolder(await folder(MailFolderRole.Other, 'Projects'));
    expect(session.commands.filter((command: string): boolean => command.startsWith('DELETE'))).toEqual([
      'DELETE Projects/Orbit',
      'DELETE Projects',
    ]);
  });

  it('fetches older mail below the oldest UID it listed', async (): Promise<void> => {
    for (let index: number = 0; index < 60; index++) {
      session.deliver('INBOX', original);
    }
    const inbox: MailFolder = await folder(MailFolderRole.Inbox);
    const page: OlderPage = await provider.fetchOlder(inbox, '11', undefined);
    expect(page.messages.map((message: MailMessageSummary): number => imapMessageAddress(message.id).uid)).toEqual([
      10, 9, 8, 7, 6, 5, 4, 3, 2, 1,
    ]);
    expect(page.cursor).toBeUndefined();
  });

  it('hears at once when the inbox changes', async (): Promise<void> => {
    await provider.listFolders();
    session.touchInbox();
    expect(inboxChanges).toBe(1);
    await provider.close();
    session.touchInbox();
    expect(inboxChanges).toBe(1);
  });
});
