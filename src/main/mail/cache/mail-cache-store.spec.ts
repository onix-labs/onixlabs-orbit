import { pretendAccount } from '@shared/accounts/pretend-account';
import { MailCategory } from '@shared/mail/mail-category';
import type { MailFolder } from '@shared/mail/mail-folder';
import type { MailFolderRef } from '@shared/mail/mail-folder-ref';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import { PretendMailbox } from '@shared/mail/pretend/pretend-mailbox';
import { describe, expect, it } from 'vitest';

import { createMailTestDatabase } from '../../testing/create-mail-test-database';
import type { InProcessDatabase } from '../../storage/in-process-database';
import { MailCacheStore } from './mail-cache-store';
import { MailSearchMode } from './mail-search-mode';
import { asMessageId } from '../../testing/as-message-id';

async function filledCache(useFullText: boolean): Promise<MailCacheStore> {
  const database: InProcessDatabase = await createMailTestDatabase();
  const cache: MailCacheStore = new MailCacheStore(database);
  if (useFullText) {
    await cache.open();
  }
  const mailbox: PretendMailbox = new PretendMailbox(pretendAccount, new Date('2026-11-20T09:00:00Z'));
  const folders: ReadonlyArray<MailFolder> = mailbox.folders();
  await cache.saveFolders(pretendAccount.id, folders);
  for (const folder of folders) {
    await cache.applySync(
      { accountId: pretendAccount.id, folderId: folder.id },
      { changed: mailbox.messages(folder.id), removed: [], replacesAll: true, cursor: 'c', hasMore: false },
      1,
    );
  }
  return cache;
}

describe('MailCacheStore', (): void => {
  it('keeps the inbox tab the service sorted each message into', async (): Promise<void> => {
    const cache: MailCacheStore = await filledCache(true);
    const inbox: MailFolder | undefined = (await cache.listFolders())[0];
    if (inbox === undefined) {
      throw new Error('No folders.');
    }
    const messages: ReadonlyArray<MailMessageSummary> = await cache.listMessages(
      { accountId: inbox.accountId, folderId: inbox.id },
      50,
    );
    const newsletter: MailMessageSummary | undefined = messages.find(
      (message: MailMessageSummary): boolean => message.subject === 'Issue 142: Calm interfaces',
    );
    expect(newsletter?.category).toBe(MailCategory.Promotions);
    const dinner: MailMessageSummary | undefined = messages.find(
      (message: MailMessageSummary): boolean => message.subject === 'Dinner on Saturday?',
    );
    expect(dinner).toBeDefined();
    expect(dinner && 'category' in dinner).toBe(false);
  });

  it.each([true, false])(
    'searches with full text (%s) or LIKE, safely',
    async (useFullText: boolean): Promise<void> => {
      const cache: MailCacheStore = await filledCache(useFullText);
      expect(cache.searchMode).toBe(useFullText ? MailSearchMode.FullText : MailSearchMode.Like);
      const found: ReadonlyArray<MailMessageSummary> = await cache.search('roadmap', undefined, 10);
      expect(found.length).toBeGreaterThanOrEqual(2);
      await expect(cache.search('"; DROP TABLE mail_messages; --', undefined, 10)).resolves.toEqual([]);
      await expect(cache.search('100%_', undefined, 10)).resolves.toEqual([]);
    },
  );

  it('reports only messages it had never seen as new', async (): Promise<void> => {
    const cache: MailCacheStore = await filledCache(true);
    const inbox: MailFolder | undefined = (await cache.listFolders())[0];
    if (inbox === undefined) {
      throw new Error('No folders.');
    }
    const messages: ReadonlyArray<MailMessageSummary> = await cache.listMessages(
      { accountId: inbox.accountId, folderId: inbox.id },
      50,
    );
    const again: ReadonlyArray<MailMessageSummary> = await cache.applySync(
      { accountId: inbox.accountId, folderId: inbox.id },
      { changed: messages, removed: [], replacesAll: false, cursor: 'd', hasMore: false },
      2,
    );
    expect(again).toEqual([]);
    await expect(cache.cursor({ accountId: inbox.accountId, folderId: inbox.id })).resolves.toBe('d');
  });

  it('drops a folder’s other messages when a page replaces it back to its oldest', async (): Promise<void> => {
    const cache: MailCacheStore = await filledCache(true);
    const inbox: MailFolder | undefined = (await cache.listFolders())[0];
    if (inbox === undefined) {
      throw new Error('No folders.');
    }
    const ref: MailFolderRef = { accountId: inbox.accountId, folderId: inbox.id };
    const messages: ReadonlyArray<MailMessageSummary> = await cache.listMessages(ref, 50);
    await cache.applySync(
      ref,
      { changed: messages.slice(-2), removed: [], replacesAll: true, cursor: 'e', hasMore: false },
      3,
    );
    expect(await cache.listMessages(ref, 50)).toHaveLength(2);
    expect((await cache.search('lebanese', undefined, 10)).length).toBe(0);
  });

  it('keeps older mail fetched by scrolling when a page replaces the newest', async (): Promise<void> => {
    const cache: MailCacheStore = await filledCache(true);
    const inbox: MailFolder | undefined = (await cache.listFolders())[0];
    if (inbox === undefined) {
      throw new Error('No folders.');
    }
    const ref: MailFolderRef = { accountId: inbox.accountId, folderId: inbox.id };
    const messages: ReadonlyArray<MailMessageSummary> = await cache.listMessages(ref, 50);

    await cache.applySync(
      ref,
      { changed: messages.slice(0, 2), removed: [], replacesAll: true, cursor: 'f', hasMore: false },
      4,
    );

    expect(await cache.listMessages(ref, 50)).toHaveLength(messages.length);
  });

  it('keeps pages of older mail, remembers where the next starts, and knows the end', async (): Promise<void> => {
    const cache: MailCacheStore = await filledCache(true);
    const inbox: MailFolder | undefined = (await cache.listFolders())[0];
    if (inbox === undefined) {
      throw new Error('No folders.');
    }
    const ref: MailFolderRef = { accountId: inbox.accountId, folderId: inbox.id };
    const oldest: MailMessageSummary | undefined = (await cache.listMessages(ref, 50)).at(-1);
    if (oldest === undefined) {
      throw new Error('Empty.');
    }
    const older: MailMessageSummary = { ...oldest, id: asMessageId('older-1'), receivedAt: '2001-01-01T00:00:00.000Z' };

    await cache.applyOlder(ref, { messages: [older], cursor: 'next' });
    expect(await cache.olderState(ref)).toEqual({ cursor: 'next', isDone: false, oldest: '2001-01-01T00:00:00.000Z' });
    await cache.applyOlder(ref, { messages: [], cursor: undefined });

    expect((await cache.olderState(ref)).isDone).toBe(true);
    expect((await cache.listMessages(ref, 50)).at(-1)?.id).toBe('older-1');
  });

  it('keeps an account within a size, letting its oldest mail go first', async (): Promise<void> => {
    const cache: MailCacheStore = await filledCache(true);
    const inbox: MailFolder | undefined = (await cache.listFolders())[0];
    if (inbox === undefined) {
      throw new Error('No folders.');
    }
    const ref: MailFolderRef = { accountId: inbox.accountId, folderId: inbox.id };
    const before: ReadonlyArray<MailMessageSummary> = await cache.listMessages(ref, 50);

    await cache.trim(pretendAccount.id, 3);

    const all: ReadonlyArray<MailMessageSummary> = await cache.search('', pretendAccount.id, 100);
    expect(all.length).toBeLessThanOrEqual(3);
    expect((await cache.listMessages(ref, 50)).length).toBeLessThan(before.length);
  });

  it('narrows a search by filters, with or without words, and by folder', async (): Promise<void> => {
    const cache: MailCacheStore = await filledCache(true);
    const inbox: MailFolder | undefined = (await cache.listFolders())[0];
    if (inbox === undefined) {
      throw new Error('No folders.');
    }

    const unread: ReadonlyArray<MailMessageSummary> = await cache.search('', undefined, 100, {
      filters: { isUnread: true },
    });
    const fromPriya: ReadonlyArray<MailMessageSummary> = await cache.search('roadmap', undefined, 100, {
      filters: { from: 'PRIYA' },
    });
    const withFiles: ReadonlyArray<MailMessageSummary> = await cache.search('', undefined, 100, {
      folder: { accountId: inbox.accountId, folderId: inbox.id },
      filters: { hasAttachment: true },
    });

    expect(unread.length).toBeGreaterThan(0);
    expect(unread.every((message: MailMessageSummary): boolean => !message.isRead)).toBe(true);
    expect(fromPriya.every((message: MailMessageSummary): boolean => message.from.address.includes('priya'))).toBe(
      true,
    );
    expect(
      withFiles.every(
        (message: MailMessageSummary): boolean => message.hasAttachments && message.folderId === inbox.id,
      ),
    ).toBe(true);
  });

  it('treats a from filter as text, never as a pattern', async (): Promise<void> => {
    const cache: MailCacheStore = await filledCache(false);

    await expect(cache.search('', undefined, 100, { filters: { from: '%' } })).resolves.toEqual([]);
    await expect(cache.search('', undefined, 100, { filters: { from: "' OR 1=1 --" } })).resolves.toEqual([]);
  });
});
