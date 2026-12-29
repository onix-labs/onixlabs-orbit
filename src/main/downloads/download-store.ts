import * as z from 'zod';
import type { ZodSafeParseResult, ZodType } from 'zod';

import type { Database } from '../storage/database';
import type { SqliteRow } from '../storage/sqlite-row';
import type { SqliteStatement } from '../storage/sqlite-statement';
import type { StoredDownload } from './stored-download';
import type { StoredDownloadRow } from './stored-download-row';
import { storedDownloadRowSchema } from './stored-download-row-schema';

const urlChainSchema: ZodType<ReadonlyArray<string>> = z.array(z.string());

const select: string = `SELECT id, url, url_chain AS urlChain, page_url AS pageUrl, file_name AS fileName,
    save_path AS savePath, partial_path AS partialPath, mime_type AS mimeType, total_bytes AS totalBytes,
    received_bytes AS receivedBytes, state, etag AS eTag, last_modified AS lastModified, is_dangerous AS isDangerous,
    session_label AS sessionLabel, started_at AS startedAt, finished_at AS finishedAt
  FROM downloads ORDER BY started_at DESC`;

const upsert: string = `INSERT INTO downloads (id, url, url_chain, page_url, file_name, save_path, partial_path,
    mime_type, total_bytes, received_bytes, state, etag, last_modified, is_dangerous, session_label, started_at,
    finished_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT (id) DO UPDATE SET url = excluded.url, url_chain = excluded.url_chain, page_url = excluded.page_url,
    file_name = excluded.file_name, save_path = excluded.save_path, partial_path = excluded.partial_path,
    mime_type = excluded.mime_type, total_bytes = excluded.total_bytes, received_bytes = excluded.received_bytes,
    state = excluded.state, etag = excluded.etag, last_modified = excluded.last_modified,
    is_dangerous = excluded.is_dangerous, session_label = excluded.session_label, started_at = excluded.started_at,
    finished_at = excluded.finished_at`;

/**
 * The download history, in the `downloads` table. Private-window downloads never reach it.
 */
export class DownloadStore {
  public constructor(private readonly database: Database) {}

  /** Every stored download, newest first. */
  public async list(): Promise<ReadonlyArray<StoredDownload>> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(select, []);
    const downloads: Array<StoredDownload> = [];
    for (const row of rows) {
      const result: ZodSafeParseResult<StoredDownloadRow> = storedDownloadRowSchema.safeParse(row);
      if (result.success) {
        downloads.push(this.fromRow(result.data));
      }
    }
    return downloads;
  }

  public async save(download: StoredDownload): Promise<void> {
    await this.database.transaction([
      {
        sql: upsert,
        parameters: [
          download.id,
          download.url,
          JSON.stringify(download.urlChain),
          download.pageUrl ?? null,
          download.fileName,
          download.savePath,
          download.partialPath,
          download.mimeType,
          download.totalBytes,
          download.receivedBytes,
          download.state,
          download.eTag,
          download.lastModified,
          download.isDangerous ? 1 : 0,
          download.sessionLabel,
          download.startedAt,
          download.finishedAt ?? null,
        ],
      },
    ]);
  }

  public async remove(ids: ReadonlyArray<string>): Promise<void> {
    if (ids.length === 0) {
      return;
    }
    await this.database.transaction(
      ids.map((id: string): SqliteStatement => ({ sql: 'DELETE FROM downloads WHERE id = ?', parameters: [id] })),
    );
  }

  private fromRow(row: StoredDownloadRow): StoredDownload {
    return {
      ...row,
      urlChain: this.parseUrlChain(row.urlChain),
      pageUrl: row.pageUrl ?? undefined,
      isDangerous: row.isDangerous !== 0,
      finishedAt: row.finishedAt ?? undefined,
    };
  }

  private parseUrlChain(json: string): ReadonlyArray<string> {
    try {
      const parsed: unknown = JSON.parse(json);
      const result: ZodSafeParseResult<ReadonlyArray<string>> = urlChainSchema.safeParse(parsed);
      return result.success ? result.data : [];
    } catch {
      return [];
    }
  }
}
