import type { AccountId } from '@shared/accounts/account-id';
import type { MailFolder } from '@shared/mail/mail-folder';
import type { MailFolderId } from '@shared/mail/mail-folder-id';
import type { MailFolderRef } from '@shared/mail/mail-folder-ref';
import { MailFolderRole } from '@shared/mail/mail-folder-role';
import type { MailMessageId } from '@shared/mail/mail-message-id';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import { beforeEach, describe, expect, it } from 'vitest';

import { InProcessDatabase } from '../../storage/in-process-database';
import { orbitMigrations } from '../../storage/migrations/orbit-migrations';
import { Migrator } from '../../storage/migrator';
import type { SqliteRow } from '../../storage/sqlite-row';
import { asAccountId } from '../../testing/as-account-id';
import { asFolderId } from '../../testing/as-folder-id';
import { asMessageId } from '../../testing/as-message-id';
import { asThreadId } from '../../testing/as-thread-id';
import { createMailTestDatabase } from '../../testing/create-mail-test-database';
import { mailMigrations } from '../mail-migrations';
import { MailCacheStore } from './mail-cache-store';

const account: AccountId = asAccountId('account-gmail');
const inbox: MailFolderId = asFolderId('INBOX');
const work: MailFolderId = asFolderId('Label_1');
const all: MailFolderId = asFolderId('orbit-all-mail');
const trash: MailFolderId = asFolderId('TRASH');

function folder(id: MailFolderId, role: MailFolderRole, name: string): MailFolder {
  return { accountId: account, id, name, role, unreadCount: 0, totalCount: 0 };
}

function message(id: string, folderId: MailFolderId): MailMessageSummary {
  return {
    accountId: account,
    id: asMessageId(id),
    folderId,
    threadId: asThreadId(`thread-${id}`),
    from: { name: 'Sam', address: 'sam@example.com' },
    to: [],
    subject: `Message ${id}`,
    preview: 'Hello',
    receivedAt: '2026-11-20T08:00:00.000Z',
    isRead: false,
    isFlagged: false,
    hasAttachments: false,
  };
}

function ids(messages: ReadonlyArray<MailMessageSummary>): ReadonlyArray<string> {
  return messages.map((summary: MailMessageSummary): string => summary.id);
}

describe('MailCacheStore with labels', (): void => {
  let cache: MailCacheStore;
  const inboxRef: MailFolderRef = { accountId: account, folderId: inbox };
  const workRef: MailFolderRef = { accountId: account, folderId: work };
  const allRef: MailFolderRef = { accountId: account, folderId: all };

  beforeEach(async (): Promise<void> => {
    cache = new MailCacheStore(await createMailTestDatabase());
    await cache.open();
    await cache.saveFolders(account, [
      folder(inbox, MailFolderRole.Inbox, 'Inbox'),
      folder(all, MailFolderRole.All, 'All Mail'),
      folder(trash, MailFolderRole.Trash, 'Bin'),
      folder(work, MailFolderRole.Other, 'Work'),
    ]);
    const labels: ReadonlyMap<MailMessageId, ReadonlyArray<MailFolderId>> = new Map<
      MailMessageId,
      ReadonlyArray<MailFolderId>
    >([[asMessageId('m1'), [inbox, work, all]]]);
    await cache.applySync(
      inboxRef,
      {
        changed: [message('m1', inbox)],
        removed: [],
        replacesAll: true,
        cursor: '1',
        hasMore: false,
        folderIdsOf: labels,
      },
      1,
    );
  });

  it('lists a message with two labels under both', async (): Promise<void> => {
    expect(ids(await cache.listMessages(inboxRef, 10))).toEqual(['m1']);
    expect(ids(await cache.listMessages(workRef, 10))).toEqual(['m1']);
    expect((await cache.listMessages(workRef, 10))[0]?.folderId).toBe(work);
    expect(await cache.foldersOf(account, asMessageId('m1'))).toEqual([inbox, all, work]);
  });

  it('keeps a message in the inbox when its other label’s folder is synced', async (): Promise<void> => {
    await cache.applySync(
      workRef,
      { changed: [message('m1', work)], removed: [], replacesAll: true, cursor: '2', hasMore: false },
      2,
    );
    await cache.applySync(workRef, { changed: [], removed: [], replacesAll: true, cursor: '3', hasMore: false }, 3);

    expect(ids(await cache.listMessages(inboxRef, 10))).toEqual(['m1']);
    expect(ids(await cache.listMessages(workRef, 10))).toEqual([]);
  });

  it('keeps an archived message in All Mail and in search', async (): Promise<void> => {
    const summary: MailMessageSummary | undefined = await cache.getSummary(account, asMessageId('m1'));
    if (summary === undefined) {
      throw new Error('Not kept.');
    }

    await cache.move(summary, summary.id, { leavesAll: false, leaves: [inbox], joins: [all] });

    expect(ids(await cache.listMessages(inboxRef, 10))).toEqual([]);
    expect(ids(await cache.listMessages(allRef, 10))).toEqual(['m1']);
    expect(ids(await cache.search('Message', undefined, 10))).toEqual(['m1']);
    expect((await cache.getSummary(account, asMessageId('m1')))?.folderId).not.toBe(inbox);
  });

  it('counts an unread message in every folder it is in', async (): Promise<void> => {
    const before: ReadonlyArray<MailFolder> = await cache.listFolders();
    const summary: MailMessageSummary | undefined = await cache.getSummary(account, asMessageId('m1'));
    if (summary === undefined) {
      throw new Error('Not kept.');
    }

    await cache.setRead(summary, true);

    const unreadOf: (folders: ReadonlyArray<MailFolder>, id: MailFolderId) => number = (
      folders: ReadonlyArray<MailFolder>,
      id: MailFolderId,
    ): number => folders.find((candidate: MailFolder): boolean => candidate.id === id)?.unreadCount ?? -1;
    expect(unreadOf(await cache.listFolders(), work)).toBe(Math.max(0, unreadOf(before, work) - 1));
  });

  it('forgets a message once it is in no folder Orbit shows', async (): Promise<void> => {
    await cache.applySync(
      inboxRef,
      { changed: [], removed: [asMessageId('m1')], replacesAll: false, cursor: '4', hasMore: false },
      4,
    );
    await cache.applySync(
      workRef,
      { changed: [], removed: [asMessageId('m1')], replacesAll: false, cursor: '5', hasMore: false },
      5,
    );
    expect(await cache.getSummary(account, asMessageId('m1'))).toBeDefined();

    await cache.applySync(
      allRef,
      { changed: [], removed: [asMessageId('m1')], replacesAll: false, cursor: '6', hasMore: false },
      6,
    );

    expect(await cache.getSummary(account, asMessageId('m1'))).toBeUndefined();
    expect(await cache.search('Message', undefined, 10)).toEqual([]);
  });

  it('never links a message to a folder it doesn’t know', async (): Promise<void> => {
    const labels: ReadonlyMap<MailMessageId, ReadonlyArray<MailFolderId>> = new Map<
      MailMessageId,
      ReadonlyArray<MailFolderId>
    >([[asMessageId('m2'), [inbox, asFolderId('Label_unknown')]]]);

    await cache.applySync(
      inboxRef,
      {
        changed: [message('m2', inbox)],
        removed: [],
        replacesAll: false,
        cursor: '7',
        hasMore: false,
        folderIdsOf: labels,
      },
      7,
    );

    expect(await cache.foldersOf(account, asMessageId('m2'))).toEqual([inbox]);
  });

  it('is caught up only once a sync has nothing more to fetch', async (): Promise<void> => {
    await cache.applySync(workRef, { changed: [], removed: [], replacesAll: false, cursor: 'p', hasMore: true }, 8);
    expect(await cache.caughtUpAt(workRef)).toBeUndefined();

    await cache.applySync(workRef, { changed: [], removed: [], replacesAll: false, cursor: 'q', hasMore: false }, 9);
    await cache.applySync(workRef, { changed: [], removed: [], replacesAll: false, cursor: 'r', hasMore: false }, 10);

    expect(await cache.caughtUpAt(workRef)).toBe(9);
  });
});

describe('Mail migration 202', (): void => {
  it('puts every message already kept in the folder it was saved under, and keeps it caught up', async (): Promise<void> => {
    const database: InProcessDatabase = new InProcessDatabase();
    await new Migrator(database, [
      ...orbitMigrations,
      ...mailMigrations.filter((migration: { readonly version: number }): boolean => migration.version < 202),
    ]).migrate();
    await database.transaction([
      {
        sql: `INSERT INTO mail_folders (account_id, id, name, role, unread_count, total_count, position, sync_cursor, synced_at)
              VALUES ('account-gmail', 'INBOX', 'Inbox', 'inbox', 1, 1, 0, 'c', 50)`,
        parameters: [],
      },
      {
        sql: `INSERT INTO mail_messages (account_id, id, folder_id, thread_id, from_name, from_address, to_json, subject,
                preview, received_at, is_read, is_flagged, has_attachments)
              VALUES ('account-gmail', 'm1', 'INBOX', 't1', 'Sam', 'sam@example.com', '[]', 'Kept', '', '2026-11-20T08:00:00.000Z', 0, 0, 0)`,
        parameters: [],
      },
    ]);

    await new Migrator(database, [...orbitMigrations, ...mailMigrations]).migrate();

    const cache: MailCacheStore = new MailCacheStore(database);
    expect(ids(await cache.listMessages({ accountId: account, folderId: inbox }, 10))).toEqual(['m1']);
    expect(await cache.caughtUpAt({ accountId: account, folderId: inbox })).toBe(50);
    const links: ReadonlyArray<SqliteRow> = await database.query('SELECT * FROM mail_message_folders', []);
    expect(links).toHaveLength(1);
  });
});
