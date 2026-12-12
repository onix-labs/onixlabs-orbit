import { isAccountId } from '@shared/accounts/is-account-id';
import { isMailMessageId } from '@shared/mail/is-mail-message-id';
import type { MailThreadId } from '@shared/mail/mail-thread-id';
import type { AccountId } from '@shared/accounts/account-id';
import type { MailFolder } from '@shared/mail/mail-folder';
import type { MailFolderId } from '@shared/mail/mail-folder-id';
import type { MailFolderRef } from '@shared/mail/mail-folder-ref';
import type { MailSearchFilters } from '@shared/mail/mail-search-filters';
import { MailFolderRole } from '@shared/mail/mail-folder-role';
import { mailFolderSchema } from '@shared/mail/mail-folder-schema';
import { isMailFolderId } from '@shared/mail/is-mail-folder-id';
import type { MailMessageId } from '@shared/mail/mail-message-id';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import type { ZodSafeParseResult } from 'zod';

import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';
import type { SqliteStatement } from '../../storage/sqlite-statement';
import type { SqliteValue } from '../../storage/sqlite-value';
import type { FolderSyncPage } from '../providers/folder-sync-page';
import type { OlderPage } from '../providers/older-page';
import type { SearchHits } from '../providers/search-hits';
import type { LocalSearchScope } from './local-search-scope';
import type { OlderState } from './older-state';
import type { FolderChange } from './folder-change';
import { buildFullTextQuery } from './build-full-text-query';
import type { FolderRow } from './folder-row';
import { folderRowSchema } from './folder-row-schema';
import type { MailMessageDetail } from './mail-message-detail';
import { mailMessageDetailSchema } from './mail-message-detail-schema';
import { MailSearchMode } from './mail-search-mode';
import { messageColumns } from './message-columns';
import { MessageRowMapper } from './message-row-mapper';

const folderColumns: string =
  'account_id AS accountId, id, name, role, unread_count AS unreadCount, total_count AS totalCount, parent_id AS parentId';

/** The same columns, with the folder a message is listed under rather than its first folder. */
const listedColumns: string = messageColumns.replace('m.folder_id AS folderId', 'l.folder_id AS folderId');

// A message is listed first under its inbox, and under All Mail only when it is nowhere else.
const firstFolder: string = `(SELECT l.folder_id FROM mail_message_folders l
  LEFT JOIN mail_folders f ON f.account_id = l.account_id AND f.id = l.folder_id
  WHERE l.account_id = mail_messages.account_id AND l.message_id = mail_messages.id
  ORDER BY CASE f.role WHEN '${MailFolderRole.Inbox}' THEN 0 WHEN '${MailFolderRole.All}' THEN 2 ELSE 1 END, f.position
  LIMIT 1)`;

const orphan: string = `NOT EXISTS (SELECT 1 FROM mail_message_folders l
  WHERE l.account_id = m.account_id AND l.message_id = m.id)`;

function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, (character: string): string => `\\${character}`);
}

/**
 * The local copy of recent mail: folders, message summaries, the bodies of opened messages, and a
 * search index. A message can be in several folders (Gmail's labels): `mail_message_folders` links
 * them, and a message no folder holds any more is forgotten. It can be cleared at any time; the
 * mail itself stays in the account. Every write goes through the storage thread, so the main
 * process never waits on the disk.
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
      sql: `INSERT INTO mail_folders (account_id, id, name, role, unread_count, total_count, position, parent_id)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?)
              ON CONFLICT (account_id, id) DO UPDATE SET name = excluded.name, role = excluded.role,
                unread_count = excluded.unread_count, total_count = excluded.total_count, position = excluded.position,
                parent_id = excluded.parent_id`,
      parameters: [
        accountId,
        folder.id,
        folder.name,
        folder.role,
        folder.unreadCount,
        folder.totalCount,
        position,
        folder.parentId ?? null,
      ],
    }));
    statements.push(
      { sql: `DELETE FROM mail_message_folders WHERE account_id = ?${keepMessages}`, parameters: [accountId, ...ids] },
      ...this.forgetOrphans(accountId),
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
   * When a folder first finished a sync with nothing more to fetch, so that what turns up in it
   * afterwards is new mail rather than older mail still being fetched.
   * @param ref The folder.
   * @returns Returns the time in milliseconds since the epoch, or `undefined` when it hasn't yet.
   */
  public async caughtUpAt(ref: MailFolderRef): Promise<number | undefined> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT caught_up_at AS caughtUpAt FROM mail_folders WHERE account_id = ? AND id = ?',
      [ref.accountId, ref.folderId],
    );
    const caughtUpAt: unknown = rows[0]?.['caughtUpAt'];
    return typeof caughtUpAt === 'number' ? caughtUpAt : undefined;
  }

  /**
   * Keeps a page of a folder's older mail, leaving what is kept already, and where the next
   * page starts (or that there is none).
   * @param ref The folder.
   * @param page The page.
   */
  public async applyOlder(ref: MailFolderRef, page: OlderPage): Promise<void> {
    const statements: Array<SqliteStatement> = [];
    for (const message of page.messages) {
      statements.push(
        this.upsert(message),
        ...this.linkSynced(ref, message.id, page.folderIdsOf?.get(message.id)),
        this.settleFirstFolder(ref.accountId, message.id),
        ...this.indexRow(ref.accountId, message.id),
      );
    }
    statements.push({
      sql: 'UPDATE mail_folders SET older_cursor = ?, older_done = ? WHERE account_id = ? AND id = ?',
      parameters: [page.cursor ?? null, page.cursor === undefined ? 1 : 0, ref.accountId, ref.folderId],
    });
    await this.database.transaction(statements);
  }

  /**
   * How far back a folder has been fetched.
   * @param ref The folder.
   * @returns Returns where its next older page starts, whether it has none, and its oldest message kept.
   */
  public async olderState(ref: MailFolderRef): Promise<OlderState> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT f.older_cursor AS cursor, f.older_done AS done,
         (SELECT MIN(m.received_at) FROM mail_message_folders l JOIN mail_messages m
            ON m.account_id = l.account_id AND m.id = l.message_id
          WHERE l.account_id = f.account_id AND l.folder_id = f.id) AS oldest
       FROM mail_folders f WHERE f.account_id = ? AND f.id = ?`,
      [ref.accountId, ref.folderId],
    );
    const row: SqliteRow | undefined = rows[0];
    const cursor: unknown = row?.['cursor'];
    const oldest: unknown = row?.['oldest'];
    return {
      cursor: typeof cursor === 'string' ? cursor : undefined,
      isDone: row?.['done'] === 1,
      oldest: typeof oldest === 'string' ? oldest : undefined,
    };
  }

  /**
   * Keeps an account's copy within a size, forgetting its oldest mail first (flagged mail last), and
   * lets its folders fetch back again what was forgotten.
   * @param accountId The account.
   * @param maximum How many messages to keep.
   */
  public async trim(accountId: AccountId, maximum: number): Promise<void> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT COUNT(*) AS count FROM mail_messages WHERE account_id = ?',
      [accountId],
    );
    const count: unknown = rows[0]?.['count'];
    if (typeof count !== 'number' || count <= maximum) {
      return;
    }
    const doomed: string = `SELECT id FROM mail_messages WHERE account_id = ?
      ORDER BY is_flagged ASC, received_at ASC LIMIT ?`;
    const parameters: ReadonlyArray<SqliteValue> = [accountId, count - maximum];
    await this.database.transaction([
      {
        sql: `DELETE FROM mail_message_folders WHERE account_id = ? AND message_id IN (${doomed})`,
        parameters: [accountId, ...parameters],
      },
      ...this.forgetOrphans(accountId),
      {
        sql: 'UPDATE mail_folders SET older_cursor = NULL, older_done = 0 WHERE account_id = ?',
        parameters: [accountId],
      },
    ]);
  }

  /**
   * The folders a message is in.
   * @param accountId The account.
   * @param id The message.
   * @returns Returns their ids, in the order the folders show.
   */
  public async foldersOf(accountId: AccountId, id: MailMessageId): Promise<ReadonlyArray<MailFolderId>> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT l.folder_id AS folderId FROM mail_message_folders l
       JOIN mail_folders f ON f.account_id = l.account_id AND f.id = l.folder_id
       WHERE l.account_id = ? AND l.message_id = ? ORDER BY f.position`,
      [accountId, id],
    );
    return rows.flatMap((row: SqliteRow): ReadonlyArray<MailFolderId> => {
      const folderId: unknown = row['folderId'];
      return isMailFolderId(folderId) ? [folderId] : [];
    });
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
      statements.push(
        this.upsert(message),
        ...this.linkSynced(ref, message.id, page.folderIdsOf?.get(message.id)),
        this.settleFirstFolder(ref.accountId, message.id),
        ...this.indexRow(ref.accountId, message.id),
      );
    }
    for (const id of page.removed) {
      statements.push(
        {
          sql: 'DELETE FROM mail_message_folders WHERE account_id = ? AND message_id = ? AND folder_id = ?',
          parameters: [ref.accountId, id, ref.folderId],
        },
        this.settleFirstFolder(ref.accountId, id),
      );
    }
    if (page.replacesAll) {
      // The page is the whole folder back to its oldest message: older mail fetched as the user
      // scrolled is outside what it covers, and stays.
      const ids: Array<string> = page.changed.map((message: MailMessageSummary): string => message.id);
      const notIn: string = ids.length === 0 ? '' : ` AND message_id NOT IN (${ids.map((): string => '?').join(', ')})`;
      const oldest: string | undefined = page.changed
        .map((message: MailMessageSummary): string => message.receivedAt)
        .reduce<string | undefined>(
          (earliest: string | undefined, at: string): string =>
            earliest === undefined || at < earliest ? at : earliest,
          undefined,
        );
      const span: string =
        oldest === undefined
          ? ''
          : ' AND message_id IN (SELECT id FROM mail_messages WHERE account_id = ? AND received_at >= ?)';
      statements.push({
        sql: `DELETE FROM mail_message_folders WHERE account_id = ? AND folder_id = ?${notIn}${span}`,
        parameters: [ref.accountId, ref.folderId, ...ids, ...(oldest === undefined ? [] : [ref.accountId, oldest])],
      });
    }
    statements.push(...this.forgetOrphans(ref.accountId), {
      sql: `UPDATE mail_folders SET sync_cursor = ?, synced_at = ?,
              caught_up_at = COALESCE(caught_up_at, CASE WHEN ? = 1 THEN NULL ELSE ? END)
            WHERE account_id = ? AND id = ?`,
      parameters: [page.cursor ?? null, syncedAt, page.hasMore ? 1 : 0, syncedAt, ref.accountId, ref.folderId],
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
            `SELECT ${listedColumns} FROM mail_message_folders l
             JOIN mail_folders f ON f.account_id = l.account_id AND f.id = l.folder_id
             JOIN mail_messages m ON m.account_id = l.account_id AND m.id = l.message_id
             WHERE f.role = ? ORDER BY m.received_at DESC LIMIT ?`,
            [MailFolderRole.Inbox, limit],
          )
        : await this.database.query(
            `SELECT ${listedColumns} FROM mail_message_folders l
             JOIN mail_messages m ON m.account_id = l.account_id AND m.id = l.message_id
             WHERE l.account_id = ? AND l.folder_id = ? ORDER BY m.received_at DESC LIMIT ?`,
            [folder.accountId, folder.folderId, limit],
          );
    return this.mapper.toSummaries(rows);
  }

  /**
   * The messages of an account from one sender that arrived at one moment: how a message is known
   * again after a move gave it another id.
   * @param accountId The account.
   * @param fromAddress The sender's address, in any case.
   * @param receivedAt When it arrived, as an ISO 8601 date and time.
   * @returns Returns the messages.
   */
  public async findArrived(
    accountId: AccountId,
    fromAddress: string,
    receivedAt: string,
  ): Promise<ReadonlyArray<MailMessageSummary>> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT ${messageColumns} FROM mail_messages m
       WHERE m.received_at = ? AND m.account_id = ? AND m.from_address = ? COLLATE NOCASE`,
      [receivedAt, accountId, fromAddress],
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

  /**
   * Every message kept of one conversation, from every folder (the user's own replies in Sent
   * among them) except Deleted, oldest first.
   * @param accountId The account.
   * @param threadId The conversation.
   * @param limit The most to list.
   * @returns Returns the messages.
   */
  public async threadMessages(
    accountId: AccountId,
    threadId: MailThreadId,
    limit: number,
  ): Promise<ReadonlyArray<MailMessageSummary>> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT ${messageColumns} FROM mail_messages m
       WHERE m.account_id = ? AND m.thread_id = ?
         AND NOT EXISTS (
           SELECT 1 FROM mail_message_folders l
           JOIN mail_folders f ON f.account_id = l.account_id AND f.id = l.folder_id
           WHERE l.account_id = m.account_id AND l.message_id = m.id AND f.role = ?
         )
       ORDER BY m.received_at ASC LIMIT ?`,
      [accountId, threadId, MailFolderRole.Trash, limit],
    );
    return this.mapper.toSummaries(rows);
  }

  public async saveSummary(message: MailMessageSummary): Promise<void> {
    await this.database.transaction([this.upsert(message), ...this.indexRow(message.accountId, message.id)]);
  }

  /**
   * The messages of a folder received since a time whose text was never downloaded, newest first,
   * for fetching ahead so they can be read offline.
   * @param ref The folder.
   * @param since The earliest time, ISO 8601.
   * @param limit The most to list.
   * @returns Returns the messages.
   */
  public async withoutDetail(
    ref: MailFolderRef,
    since: string,
    limit: number,
  ): Promise<ReadonlyArray<MailMessageSummary>> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT ${listedColumns} FROM mail_message_folders l
       JOIN mail_messages m ON m.account_id = l.account_id AND m.id = l.message_id
       LEFT JOIN mail_bodies b ON b.account_id = m.account_id AND b.message_id = m.id
       WHERE l.account_id = ? AND l.folder_id = ? AND m.received_at >= ? AND b.message_id IS NULL
       ORDER BY m.received_at DESC LIMIT ?`,
      [ref.accountId, ref.folderId, since, limit],
    );
    return this.mapper.toSummaries(rows);
  }

  /** The space downloaded message text takes, in bytes (as stored, near enough). */
  public async downloadedBytes(): Promise<number> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT COALESCE(SUM(LENGTH(detail_json) + LENGTH(body_text)), 0) AS used FROM mail_bodies',
      [],
    );
    return Number(rows[0]?.['used'] ?? 0);
  }

  /**
   * Lets go of downloaded message text until it fits in a limit, the longest unread first (by when
   * it was last opened, or else downloaded). The messages stay listed; their text is fetched again
   * when opened.
   * @param limitBytes The limit.
   * @returns Returns how many were let go.
   */
  public async trimDownloads(limitBytes: number): Promise<number> {
    let removed: number = 0;
    for (let round: number = 0; round < 1000 && (await this.downloadedBytes()) > limitBytes; round++) {
      const rows: ReadonlyArray<SqliteRow> = await this.database.query(
        `SELECT account_id AS accountId, message_id AS messageId FROM mail_bodies
         ORDER BY COALESCE(used_at, fetched_at) ASC LIMIT 25`,
        [],
      );
      if (rows.length === 0) {
        break;
      }
      await this.forgetBodies(rows);
      removed += rows.length;
    }
    return removed;
  }

  /** Lets go of every downloaded message's text. */
  public async clearDownloads(): Promise<void> {
    for (;;) {
      const rows: ReadonlyArray<SqliteRow> = await this.database.query(
        'SELECT account_id AS accountId, message_id AS messageId FROM mail_bodies LIMIT 200',
        [],
      );
      if (rows.length === 0) {
        return;
      }
      await this.forgetBodies(rows);
    }
  }

  // Removes downloaded text, and searches the messages by what is listed of them from then on.
  private async forgetBodies(rows: ReadonlyArray<SqliteRow>): Promise<void> {
    const statements: Array<SqliteStatement> = [];
    for (const row of rows) {
      const accountId: unknown = row['accountId'];
      const messageId: unknown = row['messageId'];
      if (typeof accountId !== 'string' || typeof messageId !== 'string') {
        continue;
      }
      statements.push({
        sql: 'DELETE FROM mail_bodies WHERE account_id = ? AND message_id = ?',
        parameters: [accountId, messageId],
      });
      if (isAccountId(accountId) && isMailMessageId(messageId)) {
        statements.push(...this.indexRow(accountId, messageId));
      }
    }
    await this.database.transaction(statements);
  }

  public async getDetail(accountId: AccountId, id: MailMessageId): Promise<MailMessageDetail | undefined> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT detail_json AS detail FROM mail_bodies WHERE account_id = ? AND message_id = ?',
      [accountId, id],
    );
    if (rows.length > 0) {
      await this.database.transaction([
        {
          sql: 'UPDATE mail_bodies SET used_at = ? WHERE account_id = ? AND message_id = ?',
          parameters: [Date.now(), accountId, id],
        },
      ]);
    }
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
      // Every folder it is in counts it: a Gmail message in the inbox and a label is unread in both.
      {
        sql: `UPDATE mail_folders SET unread_count = MAX(0, unread_count + ?) WHERE account_id = ? AND id IN
                (SELECT folder_id FROM mail_message_folders WHERE account_id = ? AND message_id = ?)`,
        parameters: [change, message.accountId, message.accountId, message.id],
      },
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
   * Records a move, an archive or a label added or taken off, which may give the message a new id.
   * A message left in no folder Orbit shows is forgotten.
   * @param message The message as it was.
   * @param newId Its id now.
   * @param change The folders it left and joined.
   */
  public async move(message: MailMessageSummary, newId: MailMessageId, change: FolderChange): Promise<void> {
    const accountId: AccountId = message.accountId;
    const unread: number = message.isRead ? 0 : 1;
    const statements: Array<SqliteStatement> = [];
    if (newId !== message.id) {
      // A sync may already have seen the message under its new id; the moved row replaces that one.
      statements.push(...this.deleteRow(accountId, newId), ...this.renameRow(accountId, message.id, newId));
    }
    const leaves: string = change.leaves.map((): string => '?').join(', ');
    const left: string = change.leavesAll
      ? 'account_id = ? AND message_id = ?'
      : `account_id = ? AND message_id = ? AND folder_id IN (${leaves === '' ? "''" : leaves})`;
    const leftParameters: ReadonlyArray<SqliteValue> = change.leavesAll
      ? [accountId, newId]
      : [accountId, newId, ...change.leaves];
    statements.push(
      {
        sql: `UPDATE mail_folders SET unread_count = MAX(0, unread_count - ?), total_count = MAX(0, total_count - 1)
              WHERE account_id = ? AND id IN (SELECT folder_id FROM mail_message_folders WHERE ${left})`,
        parameters: [unread, accountId, ...leftParameters],
      },
      { sql: `DELETE FROM mail_message_folders WHERE ${left}`, parameters: leftParameters },
    );
    for (const folderId of change.joins) {
      statements.push(
        {
          sql: `UPDATE mail_folders SET unread_count = unread_count + ?, total_count = total_count + 1
                WHERE account_id = ? AND id = ? AND NOT EXISTS (SELECT 1 FROM mail_message_folders
                  WHERE account_id = ? AND message_id = ? AND folder_id = ?)`,
          parameters: [unread, accountId, folderId, accountId, newId, folderId],
        },
        this.link(accountId, newId, folderId),
      );
    }
    statements.push(this.settleFirstFolder(accountId, newId), ...this.forgetOrphans(accountId));
    await this.database.transaction(statements);
  }

  public async delete(message: MailMessageSummary): Promise<void> {
    await this.database.transaction([
      {
        sql: `UPDATE mail_folders SET unread_count = MAX(0, unread_count - ?), total_count = MAX(0, total_count - 1)
              WHERE account_id = ? AND id IN
                (SELECT folder_id FROM mail_message_folders WHERE account_id = ? AND message_id = ?)`,
        parameters: [message.isRead ? 0 : 1, message.accountId, message.accountId, message.id],
      },
      ...this.deleteRow(message.accountId, message.id),
    ]);
  }

  /**
   * Searches the mail kept here: words in the subject, sender, preview or (once opened) text, and
   * the filters, in one account or folder or everywhere.
   * @param query The words; may be empty when there are filters.
   * @param accountId One account, or every account.
   * @param limit How many, at most.
   * @param scope One folder, and the filters.
   * @returns Returns the messages, newest first.
   */
  public async search(
    query: string,
    accountId: AccountId | undefined,
    limit: number,
    scope: LocalSearchScope = {},
  ): Promise<ReadonlyArray<MailMessageSummary>> {
    const conditions: Array<string> = [];
    const parameters: Array<SqliteValue> = [];
    if (accountId !== undefined) {
      conditions.push('m.account_id = ?');
      parameters.push(accountId);
    }
    if (scope.folder !== undefined) {
      conditions.push(
        'EXISTS (SELECT 1 FROM mail_message_folders l WHERE l.account_id = m.account_id AND l.message_id = m.id AND l.account_id = ? AND l.folder_id = ?)',
      );
      parameters.push(scope.folder.accountId, scope.folder.folderId);
    }
    this.filterConditions(scope.filters, conditions, parameters);
    const words: ReadonlyArray<string> = query.split(/\s+/).filter((word: string): boolean => word !== '');
    if (words.length === 0) {
      if (conditions.length === 0) {
        return [];
      }
      const rows: ReadonlyArray<SqliteRow> = await this.database.query(
        `SELECT ${messageColumns} FROM mail_messages m WHERE ${conditions.join(' AND ')}
         ORDER BY m.received_at DESC LIMIT ?`,
        [...parameters, limit],
      );
      return this.mapper.toSummaries(rows);
    }
    const extra: string = conditions.length === 0 ? '' : ` AND ${conditions.join(' AND ')}`;
    if (this.mode === MailSearchMode.FullText) {
      const match: string | undefined = buildFullTextQuery(query);
      if (match === undefined) {
        return [];
      }
      const rows: ReadonlyArray<SqliteRow> = await this.database.query(
        `SELECT ${messageColumns} FROM mail_search s JOIN mail_messages m ON m.rowid = s.rowid
         WHERE mail_search MATCH ?${extra} ORDER BY m.received_at DESC LIMIT ?`,
        [match, ...parameters, limit],
      );
      return this.mapper.toSummaries(rows);
    }
    const haystack: string =
      "(m.subject || ' ' || m.from_name || ' ' || m.from_address || ' ' || m.preview || ' ' || COALESCE(b.body_text, ''))";
    const matches: string = words.map((): string => `${haystack} LIKE ? ESCAPE '\\'`).join(' AND ');
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT ${messageColumns} FROM mail_messages m
       LEFT JOIN mail_bodies b ON b.account_id = m.account_id AND b.message_id = m.id
       WHERE ${matches}${extra} ORDER BY m.received_at DESC LIMIT ?`,
      [...words.map((word: string): string => `%${escapeLike(word)}%`), ...parameters, limit],
    );
    return this.mapper.toSummaries(rows);
  }

  /**
   * Keeps what an account's own search found, so it can be opened: each message in the folders it
   * is in that Orbit shows.
   * @param accountId The account.
   * @param hits What was found.
   */
  public async saveFound(accountId: AccountId, hits: SearchHits): Promise<void> {
    const statements: Array<SqliteStatement> = [];
    for (const message of hits.messages) {
      const folderIds: ReadonlyArray<MailFolderId> = hits.folderIdsOf?.get(message.id) ?? [message.folderId];
      statements.push(
        this.upsert(message),
        ...folderIds.map((folderId: MailFolderId): SqliteStatement => this.link(accountId, message.id, folderId)),
        ...this.indexRow(accountId, message.id),
      );
    }
    if (statements.length > 0) {
      await this.database.transaction(statements);
    }
  }

  private filterConditions(
    filters: MailSearchFilters | undefined,
    conditions: Array<string>,
    parameters: Array<SqliteValue>,
  ): void {
    const from: string = filters?.from?.trim().toLowerCase() ?? '';
    if (from !== '') {
      conditions.push("(lower(m.from_name) LIKE ? ESCAPE '\\' OR lower(m.from_address) LIKE ? ESCAPE '\\')");
      parameters.push(`%${escapeLike(from)}%`, `%${escapeLike(from)}%`);
    }
    const to: string = filters?.to?.trim().toLowerCase() ?? '';
    if (to !== '') {
      conditions.push("lower(m.to_json) LIKE ? ESCAPE '\\'");
      parameters.push(`%${escapeLike(to)}%`);
    }
    if (filters?.hasAttachment === true) {
      conditions.push('m.has_attachments = 1');
    }
    if (filters?.isUnread === true) {
      conditions.push('m.is_read = 0');
    }
    if (filters?.isFlagged === true) {
      conditions.push('m.is_flagged = 1');
    }
    if (filters?.after !== undefined) {
      conditions.push('m.received_at >= ?');
      parameters.push(filters.after);
    }
    if (filters?.before !== undefined) {
      conditions.push('m.received_at < ?');
      parameters.push(filters.before);
    }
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
      { sql: 'DELETE FROM mail_message_folders WHERE account_id = ?', parameters: [accountId] },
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
              preview, received_at, is_read, is_flagged, has_attachments, category)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT (account_id, id) DO UPDATE SET thread_id = excluded.thread_id,
              from_name = excluded.from_name, from_address = excluded.from_address, to_json = excluded.to_json,
              subject = excluded.subject, preview = excluded.preview, received_at = excluded.received_at,
              is_read = excluded.is_read, is_flagged = excluded.is_flagged, has_attachments = excluded.has_attachments,
              category = excluded.category`,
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
        message.category ?? null,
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
      { sql: 'DELETE FROM mail_message_folders WHERE account_id = ? AND message_id = ?', parameters: [accountId, id] },
      { sql: 'DELETE FROM mail_messages WHERE account_id = ? AND id = ?', parameters: [accountId, id] },
    ];
  }

  private renameRow(accountId: AccountId, id: MailMessageId, newId: MailMessageId): ReadonlyArray<SqliteStatement> {
    return [
      {
        sql: 'UPDATE mail_bodies SET message_id = ? WHERE account_id = ? AND message_id = ?',
        parameters: [newId, accountId, id],
      },
      {
        sql: 'UPDATE mail_message_folders SET message_id = ? WHERE account_id = ? AND message_id = ?',
        parameters: [newId, accountId, id],
      },
      { sql: 'UPDATE mail_messages SET id = ? WHERE account_id = ? AND id = ?', parameters: [newId, accountId, id] },
    ];
  }

  // Given every folder the message is in, those replace what was kept. Without, it joins the folder
  // synced and stays wherever else it was until those folders' own syncs say it left.
  private linkSynced(
    ref: MailFolderRef,
    id: MailMessageId,
    folderIds: ReadonlyArray<MailFolderId> | undefined,
  ): ReadonlyArray<SqliteStatement> {
    if (folderIds === undefined) {
      return [this.link(ref.accountId, id, ref.folderId)];
    }
    return [
      {
        sql: 'DELETE FROM mail_message_folders WHERE account_id = ? AND message_id = ?',
        parameters: [ref.accountId, id],
      },
      ...folderIds.map((folderId: MailFolderId): SqliteStatement => this.link(ref.accountId, id, folderId)),
    ];
  }

  // Only folders Orbit knows are linked, so a label it doesn't show never holds a message.
  private link(accountId: AccountId, id: MailMessageId, folderId: MailFolderId): SqliteStatement {
    return {
      sql: `INSERT OR IGNORE INTO mail_message_folders (account_id, message_id, folder_id)
            SELECT account_id, ?, id FROM mail_folders WHERE account_id = ? AND id = ?`,
      parameters: [id, accountId, folderId],
    };
  }

  // The folder a message names when it is looked up by id: its inbox, if it is in it.
  private settleFirstFolder(accountId: AccountId, id: MailMessageId): SqliteStatement {
    return {
      sql: `UPDATE mail_messages SET folder_id = COALESCE(${firstFolder}, folder_id) WHERE account_id = ? AND id = ?`,
      parameters: [accountId, id],
    };
  }

  private forgetOrphans(accountId: AccountId): ReadonlyArray<SqliteStatement> {
    const where: string = `m.account_id = ? AND ${orphan}`;
    return [
      ...this.forgetSearchRows(`rowid IN (SELECT m.rowid FROM mail_messages m WHERE ${where})`, [accountId]),
      {
        sql: `DELETE FROM mail_bodies WHERE account_id = ? AND message_id IN
                (SELECT m.id FROM mail_messages m WHERE ${where})`,
        parameters: [accountId, accountId],
      },
      {
        sql: `DELETE FROM mail_messages WHERE rowid IN (SELECT m.rowid FROM mail_messages m WHERE ${where})`,
        parameters: [accountId],
      },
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

  private toFolder(row: SqliteRow): ReadonlyArray<MailFolder> {
    const checked: ZodSafeParseResult<FolderRow> = folderRowSchema.safeParse(row);
    if (!checked.success) {
      return [];
    }
    const { parentId, ...rest }: FolderRow = checked.data;
    const folder: ZodSafeParseResult<MailFolder> = mailFolderSchema.safeParse(
      parentId === null ? rest : { ...rest, parentId },
    );
    return folder.success ? [folder.data] : [];
  }
}
