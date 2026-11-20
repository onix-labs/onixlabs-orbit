import { pretendAccount } from '@shared/accounts/pretend-account';
import type { MailFolder } from '@shared/mail/mail-folder';
import type { MailFolderRef } from '@shared/mail/mail-folder-ref';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import { PretendMailbox } from '@shared/mail/pretend/pretend-mailbox';
import { describe, expect, it } from 'vitest';

import { createMailTestDatabase } from '../../testing/create-mail-test-database';
import type { InProcessDatabase } from '../../storage/in-process-database';
import { MailCacheStore } from './mail-cache-store';
import { MailSearchMode } from './mail-search-mode';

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

  it('drops a folder’s other messages when a page replaces it all', async (): Promise<void> => {
    const cache: MailCacheStore = await filledCache(true);
    const inbox: MailFolder | undefined = (await cache.listFolders())[0];
    if (inbox === undefined) {
      throw new Error('No folders.');
    }
    const ref: MailFolderRef = { accountId: inbox.accountId, folderId: inbox.id };
    const messages: ReadonlyArray<MailMessageSummary> = await cache.listMessages(ref, 50);
    await cache.applySync(
      ref,
      { changed: messages.slice(0, 2), removed: [], replacesAll: true, cursor: 'e', hasMore: false },
      3,
    );
    expect(await cache.listMessages(ref, 50)).toHaveLength(2);
    expect((await cache.search('lebanese', undefined, 10)).length).toBe(0);
  });
});
