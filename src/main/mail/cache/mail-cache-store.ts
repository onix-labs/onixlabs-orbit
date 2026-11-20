import type { AccountId } from '@shared/accounts/account-id';
import type { MailFolder } from '@shared/mail/mail-folder';
import type { MailFolderId } from '@shared/mail/mail-folder-id';
import type { MailFolderRef } from '@shared/mail/mail-folder-ref';
import { MailFolderRole } from '@shared/mail/mail-folder-role';
import { mailFolderSchema } from '@shared/mail/mail-folder-schema';
import type { MailMessageId } from '@shared/mail/mail-message-id';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import type { ZodSafeParseResult } from 'zod';

import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';
import type { SqliteStatement } from '../../storage/sqlite-statement';
import type { SqliteValue } from '../../storage/sqlite-value';
import type { FolderSyncPage } from '../providers/folder-sync-page';
import { buildFullTextQuery } from './build-full-text-query';
import type { FolderRow } from './folder-row';
import { folderRowSchema } from './folder-row-schema';
import type { MailMessageDetail } from './mail-message-detail';
import { mailMessageDetailSchema } from './mail-message-detail-schema';
import { MailSearchMode } from './mail-search-mode';
import { messageColumns } from './message-columns';
import { MessageRowMapper } from './message-row-mapper';

const folderColumns: string =
  'account_id AS accountId, id, name, role, unread_count AS unreadCount, total_count AS totalCount';

function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, (character: string): string => `\\${character}`);
}

/**
 * The local copy of recent mail: folders, message summaries, the bodies of opened messages, and a
 * search index. It can be cleared at any time; the mail itself stays in the account. Every write
 * goes through the storage thread, so the main process never waits on the disk.
 */
export class MailCacheStore {
  private readonly mapper: MessageRowMapper = new MessageRowMapper();
  private mode: MailSearchMode = MailSearchMode.Like;

  public constructor(private readonly database: Database) {}

  public get searchMode(): MailSearchMode {
    return this.mode;
  }

  /**
   * Creates the full-text index when this build of SQLite has FTS5. It is made here rather than in a
   * migration so a build without FTS5 still starts, and searches with `LIKE` instead.
   * @returns Returns the search mode in use.
   */
  public async open(): Promise<MailSearchMode> {
    try {
      await this.database.transaction([
        {
          sql: "CREATE VIRTUAL TABLE IF NOT EXISTS mail_search USING fts5(subject, sender, preview, body, tokenize = 'unicode61 remove_diacritics 2')",
          parameters: [],
        },
      ]);
      this.mode = MailSearchMode.FullText;
    } catch {
      this.mode = MailSearchMode.Like;
    }
    return this.mode;
  }

  public async listFolders(): Promise<ReadonlyArray<MailFolder>> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT ${folderColumns} FROM mail_folders ORDER BY account_id, position`,
      [],
    );
    return rows.flatMap((row: SqliteRow): ReadonlyArray<MailFolder> => this.toFolder(row));
  }

  public async folderByRole(accountId: AccountId, role: MailFolderRole): Promise<MailFolder | undefined> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT ${folderColumns} FROM mail_folders WHERE account_id = ? AND role = ? ORDER BY position LIMIT 1`,
      [accountId, role],
    );
    return rows.flatMap((row: SqliteRow): ReadonlyArray<MailFolder> => this.toFolder(row))[0];
  }

  public async folder(ref: MailFolderRef): Promise<MailFolder | undefined> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT ${folderColumns} FROM mail_folders WHERE account_id = ? AND id = ?`,
      [ref.accountId, ref.folderId],
    );
    return rows.flatMap((row: SqliteRow): ReadonlyArray<MailFolder> => this.toFolder(row))[0];
  }

  /**
   * Replaces an account's folders, keeping each folder's sync position, and drops the messages of
   * folders that are gone.
   * @param accountId The account.
   * @param folders Its folders, in the order to show them.
   */
  public async saveFolders(accountId: AccountId, folders: ReadonlyArray<MailFolder>): Promise<void> {
    const ids: Array<string> = folders.map((folder: MailFolder): string => folder.id);
    const placeholders: string = ids.map((): string => '?').join(', ');
    const keep: string = ids.length === 0 ? '' : ` AND id NOT IN (${placeholders})`;
    const keepMessages: string = ids.length === 0 ? '' : ` AND folder_id NOT IN (${placeholders})`;
    const statements: Array<SqliteStatement> = folders.map((folder: MailFolder, position: number): SqliteStatement => ({
      sql: `INSERT INTO mail_folders (account_id, id, name, role, unread_count, total_count, position)
              VALUES (?, ?, ?, ?, ?, ?, ?)
              ON CONFLICT (account_id, id) DO UPDATE SET name = excluded.name, role = excluded.role,
                unread_count = excluded.unread_count, total_count = excluded.total_count, position = excluded.position`,
      parameters: [accountId, folder.id, folder.name, folder.role, folder.unreadCount, folder.totalCount, position],
    }));
    statements.push(
      ...this.forgetSearchRows(`account_id = ?${keepMessages}`, [accountId, ...ids]),
      { sql: `DELETE FROM mail_messages WHERE account_id = ?${keepMessages}`, parameters: [accountId, ...ids] },
      { sql: `DELETE FROM mail_folders WHERE account_id = ?${keep}`, parameters: [accountId, ...ids] },
    );
    await this.database.transaction(statements);
  }

  public async cursor(ref: MailFolderRef): Promise<string | undefined> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT sync_cursor AS cursor FROM mail_folders WHERE account_id = ? AND id = ?',
      [ref.accountId, ref.folderId],
    );
    const cursor: unknown = rows[0]?.['cursor'];
    return typeof cursor === 'string' ? cursor : undefined;
  }

  /**
   * Whether a folder has been synced at least once.
   * @param ref The folder.
   * @returns Returns `true` when it has.
   */
  public async wasSynced(ref: MailFolderRef): Promise<boolean> {
    return (await this.syncedAt(ref)) !== undefined;
  }

  /**
   * When a folder was last synced.
   * @param ref The folder.
   * @returns Returns the time in milliseconds since the epoch, or `undefined` when it never was.
   */
  public async syncedAt(ref: MailFolderRef): Promise<number | undefined> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT synced_at AS syncedAt FROM mail_folders WHERE account_id = ? AND id = ?',
      [ref.accountId, ref.folderId],
    );
    const syncedAt: unknown = rows[0]?.['syncedAt'];
    return typeof syncedAt === 'number' ? syncedAt : undefined;
  }

  /**
   * Applies one page of changes to a folder.
   * @param ref The folder.
   * @param page The changes.
   * @param syncedAt When, in milliseconds since the epoch.
   * @returns Returns the messages the cache had not seen in any folder before.
   */
  public async applySync(
    ref: MailFolderRef,
    page: FolderSyncPage,
    syncedAt: number,
  ): Promise<ReadonlyArray<MailMessageSummary>> {
    const known: Set<string> = await this.knownIds(
      ref.accountId,
      page.changed.map((message: MailMessageSummary): string => message.id),
    );
    const statements: Array<SqliteStatement> = [];
    for (const message of page.changed) {
      statements.push(this.upsert(message), ...this.indexRow(ref.accountId, message.id));
    }
    for (const id of page.removed) {
      statements.push(...this.deleteRow(ref.accountId, id));
    }
    if (page.replacesAll) {
      const ids: Array<string> = page.changed.map((message: MailMessageSummary): string => message.id);
      const notIn: string = ids.length === 0 ? '' : ` AND id NOT IN (${ids.map((): string => '?').join(', ')})`;
      const where: string = `account_id = ? AND folder_id = ?${notIn}`;
      statements.push(...this.forgetSearchRows(where, [ref.accountId, ref.folderId, ...ids]), {
        sql: `DELETE FROM mail_messages WHERE ${where}`,
        parameters: [ref.accountId, ref.folderId, ...ids],
      });
    }
    statements.push({
      sql: 'UPDATE mail_folders SET sync_cursor = ?, synced_at = ? WHERE account_id = ? AND id = ?',
      parameters: [page.cursor ?? null, syncedAt, ref.accountId, ref.folderId],
    });
    await this.database.transaction(statements);
    return page.changed.filter((message: MailMessageSummary): boolean => !known.has(message.id));
  }

  /**
   * The newest messages in a folder, or in every account's inbox.
   * @param folder The folder; `undefined` for the unified inbox.
   * @param limit How many.
   * @returns Returns them, newest first.
   */
  public async listMessages(
    folder: MailFolderRef | undefined,
    limit: number,
  ): Promise<ReadonlyArray<MailMessageSummary>> {
    const rows: ReadonlyArray<SqliteRow> =
      folder === undefined
        ? await this.database.query(
            `SELECT ${messageColumns} FROM mail_messages m
             JOIN mail_folders f ON f.account_id = m.account_id AND f.id = m.folder_id
             WHERE f.role = ? ORDER BY m.received_at DESC LIMIT ?`,
            [MailFolderRole.Inbox, limit],
          )
        : await this.database.query(
            `SELECT ${messageColumns} FROM mail_messages m WHERE m.account_id = ? AND m.folder_id = ?
             ORDER BY m.received_at DESC LIMIT ?`,
            [folder.accountId, folder.folderId, limit],
          );
    return this.mapper.toSummaries(rows);
  }

  public async getSummary(accountId: AccountId, id: MailMessageId): Promise<MailMessageSummary | undefined> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT ${messageColumns} FROM mail_messages m WHERE m.account_id = ? AND m.id = ?`,
      [accountId, id],
    );
    return this.mapper.toSummaries(rows)[0];
  }

  public async saveSummary(message: MailMessageSummary): Promise<void> {
    await this.database.transaction([this.upsert(message), ...this.indexRow(message.accountId, message.id)]);
  }

  public async getDetail(accountId: AccountId, id: MailMessageId): Promise<MailMessageDetail | undefined> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT detail_json AS detail FROM mail_bodies WHERE account_id = ? AND message_id = ?',
      [accountId, id],
    );
    const text: unknown = rows[0]?.['detail'];
    if (typeof text !== 'string') {
      return undefined;
    }
    try {
      const result: ZodSafeParseResult<MailMessageDetail> = mailMessageDetailSchema.safeParse(JSON.parse(text));
      return result.success ? result.data : undefined;
    } catch {
      return undefined;
    }
  }

  /**
   * Keeps an opened message's body, and adds its text to the search index.
   * @param accountId The account.
   * @param id The message.
   * @param detail What to keep.
   * @param bodyText The body as plain text, for search.
   * @param fetchedAt When, in milliseconds since the epoch.
   */
  public async saveDetail(
    accountId: AccountId,
    id: MailMessageId,
    detail: MailMessageDetail,
    bodyText: string,
    fetchedAt: number,
  ): Promise<void> {
    await this.database.transaction([
      {
        sql: `INSERT INTO mail_bodies (account_id, message_id, detail_json, body_text, fetched_at) VALUES (?, ?, ?, ?, ?)
              ON CONFLICT (account_id, message_id) DO UPDATE SET detail_json = excluded.detail_json,
                body_text = excluded.body_text, fetched_at = excluded.fetched_at`,
        parameters: [accountId, id, JSON.stringify(detail), bodyText.slice(0, 200_000), fetchedAt],
      },
      ...this.indexRow(accountId, id),
    ]);
  }

  public async setRead(message: MailMessageSummary, isRead: boolean): Promise<void> {
    const change: number = message.isRead === isRead ? 0 : isRead ? -1 : 1;
    await this.database.transaction([
      {
        sql: 'UPDATE mail_messages SET is_read = ? WHERE account_id = ? AND id = ?',
        parameters: [isRead ? 1 : 0, message.accountId, message.id],
      },
      this.adjustUnread(message.accountId, message.folderId, change),
    ]);
  }

  public async setFlagged(message: MailMessageSummary, isFlagged: boolean): Promise<void> {
    await this.database.transaction([
      {
        sql: 'UPDATE mail_messages SET is_flagged = ? WHERE account_id = ? AND id = ?',
        parameters: [isFlagged ? 1 : 0, message.accountId, message.id],
      },
    ]);
  }

  /**
   * Records a move, which may give the message a new id.
   * @param message The message as it was.
   * @param newId Its id now.
   * @param destination Its folder now, or `undefined` when it left every folder Orbit shows.
   */
  public async move(
    message: MailMessageSummary,
    newId: MailMessageId,
    destination: MailFolderId | undefined,
  ): Promise<void> {
    const unread: number = message.isRead ? 0 : 1;
    if (destination === undefined) {
      await this.delete(message);
      return;
    }
    await this.database.transaction([
      // A sync may already have seen the message under its new id; the moved row replaces that one.
      ...(newId === message.id ? [] : this.deleteRow(message.accountId, newId)),
      {
        sql: 'UPDATE mail_bodies SET message_id = ? WHERE account_id = ? AND message_id = ?',
        parameters: [newId, message.accountId, message.id],
      },
      {
        sql: 'UPDATE mail_messages SET id = ?, folder_id = ? WHERE account_id = ? AND id = ?',
        parameters: [newId, destination, message.accountId, message.id],
      },
      this.adjustUnread(message.accountId, message.folderId, -unread),
      this.adjustUnread(message.accountId, destination, unread),
      this.adjustTotal(message.accountId, message.folderId, -1),
      this.adjustTotal(message.accountId, destination, 1),
    ]);
  }

  public async delete(message: MailMessageSummary): Promise<void> {
    await this.database.transaction([
      ...this.deleteRow(message.accountId, message.id),
      this.adjustUnread(message.accountId, message.folderId, message.isRead ? 0 : -1),
      this.adjustTotal(message.accountId, message.folderId, -1),
    ]);
  }

  public async search(
    query: string,
    accountId: AccountId | undefined,
    limit: number,
  ): Promise<ReadonlyArray<MailMessageSummary>> {
    const account: string = accountId === undefined ? '' : ' AND m.account_id = ?';
    const accountParameters: ReadonlyArray<SqliteValue> = accountId === undefined ? [] : [accountId];
    if (this.mode === MailSearchMode.FullText) {
      const match: string | undefined = buildFullTextQuery(query);
      if (match === undefined) {
        return [];
      }
      const rows: ReadonlyArray<SqliteRow> = await this.database.query(
        `SELECT ${messageColumns} FROM mail_search s JOIN mail_messages m ON m.rowid = s.rowid
         WHERE mail_search MATCH ?${account} ORDER BY m.received_at DESC LIMIT ?`,
        [match, ...accountParameters, limit],
      );
      return this.mapper.toSummaries(rows);
    }
    const words: Array<string> = query.split(/\s+/).filter((word: string): boolean => word !== '');
    if (words.length === 0) {
      return [];
    }
    const haystack: string =
      "(m.subject || ' ' || m.from_name || ' ' || m.from_address || ' ' || m.preview || ' ' || COALESCE(b.body_text, ''))";
    const conditions: string = words.map((): string => `${haystack} LIKE ? ESCAPE '\\'`).join(' AND ');
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT ${messageColumns} FROM mail_messages m
       LEFT JOIN mail_bodies b ON b.account_id = m.account_id AND b.message_id = m.id
       WHERE ${conditions}${account} ORDER BY m.received_at DESC LIMIT ?`,
      [...words.map((word: string): string => `%${escapeLike(word)}%`), ...accountParameters, limit],
    );
    return this.mapper.toSummaries(rows);
  }

  public async unreadInboxCount(): Promise<number> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT COALESCE(SUM(unread_count), 0) AS count FROM mail_folders WHERE role = ?',
      [MailFolderRole.Inbox],
    );
    const count: unknown = rows[0]?.['count'];
    return typeof count === 'number' ? count : 0;
  }

  public async trustSender(address: string, at: number): Promise<void> {
    await this.database.transaction([
      {
        sql: 'INSERT INTO mail_trusted_senders (address, added_at) VALUES (?, ?) ON CONFLICT (address) DO NOTHING',
        parameters: [address.toLowerCase(), at],
      },
    ]);
  }

  public async isSenderTrusted(address: string): Promise<boolean> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT 1 AS found FROM mail_trusted_senders WHERE address = ?',
      [address.toLowerCase()],
    );
    return rows.length > 0;
  }

  /**
   * Forgets everything kept for an account, as when it is removed.
   * @param accountId The account.
   */
  public async clearAccount(accountId: AccountId): Promise<void> {
    await this.database.transaction([
      ...this.forgetSearchRows('account_id = ?', [accountId]),
      { sql: 'DELETE FROM mail_bodies WHERE account_id = ?', parameters: [accountId] },
      { sql: 'DELETE FROM mail_messages WHERE account_id = ?', parameters: [accountId] },
      { sql: 'DELETE FROM mail_folders WHERE account_id = ?', parameters: [accountId] },
    ]);
  }

  private async knownIds(accountId: AccountId, ids: ReadonlyArray<string>): Promise<Set<string>> {
    if (ids.length === 0) {
      return new Set<string>();
    }
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT id FROM mail_messages WHERE account_id = ? AND id IN (${ids.map((): string => '?').join(', ')})`,
      [accountId, ...ids],
    );
    return new Set<string>(
      rows.flatMap((row: SqliteRow): ReadonlyArray<string> => (typeof row['id'] === 'string' ? [row['id']] : [])),
    );
  }

  private upsert(message: MailMessageSummary): SqliteStatement {
    return {
      sql: `INSERT INTO mail_messages (account_id, id, folder_id, thread_id, from_name, from_address, to_json, subject,
              preview, received_at, is_read, is_flagged, has_attachments)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT (account_id, id) DO UPDATE SET folder_id = excluded.folder_id, thread_id = excluded.thread_id,
              from_name = excluded.from_name, from_address = excluded.from_address, to_json = excluded.to_json,
              subject = excluded.subject, preview = excluded.preview, received_at = excluded.received_at,
              is_read = excluded.is_read, is_flagged = excluded.is_flagged, has_attachments = excluded.has_attachments`,
      parameters: [
        message.accountId,
        message.id,
        message.folderId,
        message.threadId,
        message.from.name,
        message.from.address,
        JSON.stringify(message.to),
        message.subject,
        message.preview,
        message.receivedAt,
        message.isRead ? 1 : 0,
        message.isFlagged ? 1 : 0,
        message.hasAttachments ? 1 : 0,
      ],
    };
  }

  // The search index shares each message's rowid, so a row is found without scanning the index.
  private indexRow(accountId: AccountId, id: MailMessageId): ReadonlyArray<SqliteStatement> {
    if (this.mode !== MailSearchMode.FullText) {
      return [];
    }
    return [
      ...this.forgetSearchRows('account_id = ? AND id = ?', [accountId, id]),
      {
        sql: `INSERT INTO mail_search (rowid, subject, sender, preview, body)
              SELECT m.rowid, m.subject, m.from_name || ' ' || m.from_address, m.preview, COALESCE(b.body_text, '')
              FROM mail_messages m LEFT JOIN mail_bodies b ON b.account_id = m.account_id AND b.message_id = m.id
              WHERE m.account_id = ? AND m.id = ?`,
        parameters: [accountId, id],
      },
    ];
  }

  private deleteRow(accountId: AccountId, id: MailMessageId): ReadonlyArray<SqliteStatement> {
    return [
      ...this.forgetSearchRows('account_id = ? AND id = ?', [accountId, id]),
      { sql: 'DELETE FROM mail_bodies WHERE account_id = ? AND message_id = ?', parameters: [accountId, id] },
      { sql: 'DELETE FROM mail_messages WHERE account_id = ? AND id = ?', parameters: [accountId, id] },
    ];
  }

  private forgetSearchRows(where: string, parameters: ReadonlyArray<SqliteValue>): ReadonlyArray<SqliteStatement> {
    if (this.mode !== MailSearchMode.FullText) {
      return [];
    }
    return [
      { sql: `DELETE FROM mail_search WHERE rowid IN (SELECT rowid FROM mail_messages WHERE ${where})`, parameters },
    ];
  }

  private adjustUnread(accountId: AccountId, folderId: MailFolderId, change: number): SqliteStatement {
    return {
      sql: 'UPDATE mail_folders SET unread_count = MAX(0, unread_count + ?) WHERE account_id = ? AND id = ?',
      parameters: [change, accountId, folderId],
    };
  }

  private adjustTotal(accountId: AccountId, folderId: MailFolderId, change: number): SqliteStatement {
    return {
      sql: 'UPDATE mail_folders SET total_count = MAX(0, total_count + ?) WHERE account_id = ? AND id = ?',
      parameters: [change, accountId, folderId],
    };
  }

  private toFolder(row: SqliteRow): ReadonlyArray<MailFolder> {
    const checked: ZodSafeParseResult<FolderRow> = folderRowSchema.safeParse(row);
    if (!checked.success) {
      return [];
    }
    const folder: ZodSafeParseResult<MailFolder> = mailFolderSchema.safeParse(checked.data);
    return folder.success ? [folder.data] : [];
  }
}
