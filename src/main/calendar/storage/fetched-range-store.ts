import type { CalendarId } from '@shared/calendar/models/calendar-id';

import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';
import type { SyncWindow } from '../providers/sync-window';

/**
 * The spans of time beyond the usual window that have been fetched for each calendar, because the
 * user went there; what was fetched is kept, so going back is instant.
 */
export class FetchedRangeStore {
  public constructor(private readonly database: Database) {}

  /**
   * The parts of a span not yet fetched for a calendar since a moment.
   * @param calendarId The calendar.
   * @param span The span the user is looking at.
   * @param since Fetches before this are too old to count.
   * @returns Returns the missing spans, earliest first.
   */
  public async missing(calendarId: CalendarId, span: SyncWindow, since: number): Promise<ReadonlyArray<SyncWindow>> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT start_ms, end_ms FROM calendar_fetched_ranges WHERE calendar_id = ? AND fetched_at >= ? AND end_ms > ? AND start_ms < ? ORDER BY start_ms',
      [calendarId, since, span.start, span.end],
    );
    const gaps: Array<SyncWindow> = [];
    let cursor: number = span.start;
    for (const row of rows) {
      const start: number = Number(row['start_ms']);
      const end: number = Number(row['end_ms']);
      if (start > cursor) {
        gaps.push({ start: cursor, end: Math.min(start, span.end) });
      }
      cursor = Math.max(cursor, end);
    }
    if (cursor < span.end) {
      gaps.push({ start: cursor, end: span.end });
    }
    return gaps;
  }

  public async add(calendarId: CalendarId, span: SyncWindow, fetchedAt: number): Promise<void> {
    await this.database.transaction([
      {
        sql: 'INSERT INTO calendar_fetched_ranges (calendar_id, start_ms, end_ms, fetched_at) VALUES (?, ?, ?, ?)',
        parameters: [calendarId, span.start, span.end, fetchedAt],
      },
    ]);
  }
}
