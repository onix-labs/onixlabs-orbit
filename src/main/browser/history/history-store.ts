import type { HistoryEntry } from '@shared/browser/history-entry';
import type { HistoryQuery } from '@shared/browser/history-query';

import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';
import type { SqliteStatement } from '../../storage/sqlite-statement';
import type { SqliteValue } from '../../storage/sqlite-value';
import { likePattern } from '../storage/like-pattern';
import { numberOf } from '../storage/number-of';
import { textOf } from '../storage/text-of';
import type { ImportedVisit } from './imported-visit';
import type { VisitedPage } from './visited-page';

/**
 * The browser history: one row per visit, in SQLite. Private windows never write here.
 */
export class HistoryStore {
  public constructor(
    private readonly database: Database,
    private readonly profileId: string,
    private readonly now: () => number = Date.now,
  ) {}

  public async add(url: string, title: string): Promise<void> {
    await this.database.transaction([
      {
        sql: 'INSERT INTO history_visits (profile_id, url, title, visited_at) VALUES (?, ?, ?, ?)',
        parameters: [this.profileId, url, title, this.now()],
      },
    ]);
  }

  /**
   * Adds visits made elsewhere (in Neo), at the times they were made, leaving out any already here
   * (the same address at the same moment), so importing twice adds nothing the second time.
   * @param visits The visits.
   * @returns Returns how many were added.
   */
  public async importVisits(visits: ReadonlyArray<ImportedVisit>): Promise<number> {
    const before: number = await this.count();
    await this.database.transaction(
      visits.map((visit: ImportedVisit): SqliteStatement => ({
        sql: 'INSERT INTO history_visits (profile_id, url, title, visited_at) SELECT ?, ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM history_visits WHERE profile_id = ? AND url = ? AND visited_at = ?)',
        parameters: [
          this.profileId,
          visit.url,
          visit.title,
          visit.visitedAt,
          this.profileId,
          visit.url,
          visit.visitedAt,
        ],
      })),
    );
    return (await this.count()) - before;
  }

  /** Gives the latest visit to an address the title the page told after it was recorded. */
  public async retitle(url: string, title: string): Promise<void> {
    await this.database.transaction([
      {
        sql: 'UPDATE history_visits SET title = ? WHERE id = (SELECT MAX(id) FROM history_visits WHERE profile_id = ? AND url = ?)',
        parameters: [title, this.profileId, url],
      },
    ]);
  }

  public async search(query: HistoryQuery): Promise<ReadonlyArray<HistoryEntry>> {
    const text: string = query.text.trim();
    const parameters: Array<SqliteValue> = [];
    let where: string = 'profile_id = ? AND visited_at < ?';
    parameters.push(this.profileId, query.before ?? Number.MAX_SAFE_INTEGER);
    if (text !== '') {
      where += " AND (url LIKE ? ESCAPE '\\' OR title LIKE ? ESCAPE '\\')";
      parameters.push(likePattern(text), likePattern(text));
    }
    parameters.push(query.limit);
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT id, url, title, visited_at FROM history_visits WHERE ${where} ORDER BY visited_at DESC, id DESC LIMIT ?`,
      parameters,
    );
    return rows.map((row: SqliteRow): HistoryEntry => ({
      id: numberOf(row, 'id'),
      url: textOf(row, 'url'),
      title: textOf(row, 'title'),
      visitedAt: numberOf(row, 'visited_at'),
    }));
  }

  /**
   * The pages visited most often whose address or title contains the words, for the address bar.
   * @param text The words.
   * @param limit How many.
   * @returns Returns the pages, most visited first.
   */
  public async mostVisited(text: string, limit: number): Promise<ReadonlyArray<VisitedPage>> {
    const pattern: string = likePattern(text);
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      "SELECT url, title, COUNT(*) AS visits, MAX(visited_at) AS last_visited_at FROM history_visits WHERE profile_id = ? AND (url LIKE ? ESCAPE '\\' OR title LIKE ? ESCAPE '\\') GROUP BY url ORDER BY visits DESC, last_visited_at DESC LIMIT ?",
      [this.profileId, pattern, pattern, limit],
    );
    return rows.map((row: SqliteRow): VisitedPage => ({
      url: textOf(row, 'url'),
      title: textOf(row, 'title'),
      visits: numberOf(row, 'visits'),
      lastVisitedAt: numberOf(row, 'last_visited_at'),
    }));
  }

  public async remove(id: number): Promise<void> {
    await this.database.transaction([
      { sql: 'DELETE FROM history_visits WHERE profile_id = ? AND id = ?', parameters: [this.profileId, id] },
    ]);
  }

  /**
   * Clears history.
   * @param since Clears only the visits from this time on (ms since the epoch); earlier visits stay.
   */
  public async clear(since?: number): Promise<void> {
    await this.database.transaction([
      since === undefined
        ? { sql: 'DELETE FROM history_visits WHERE profile_id = ?', parameters: [this.profileId] }
        : {
            sql: 'DELETE FROM history_visits WHERE profile_id = ? AND visited_at >= ?',
            parameters: [this.profileId, since],
          },
    ]);
  }

  private async count(): Promise<number> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT COUNT(*) AS total FROM history_visits WHERE profile_id = ?',
      [this.profileId],
    );
    const [row] = rows;
    return row === undefined ? 0 : numberOf(row, 'total');
  }
}
