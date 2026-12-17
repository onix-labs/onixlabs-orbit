import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import type { CalendarEventId } from '@shared/calendar/models/calendar-event-id';
import { calendarEventSchema } from '@shared/calendar/models/calendar-event-schema';
import type { CalendarId } from '@shared/calendar/models/calendar-id';
import { parseCivilDate } from '@shared/calendar/time/parse-civil-date';
import { parseInstant } from '@shared/calendar/time/parse-instant';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import type { ZodSafeParseResult } from 'zod';

import type { Database } from '../../storage/database';
import { fitEvent } from '../mapping/fit-event';
import { seriesEndOf } from './series-end-of';
import type { SqliteRow } from '../../storage/sqlite-row';
import type { SqliteStatement } from '../../storage/sqlite-statement';
import type { SqliteValue } from '../../storage/sqlite-value';
import type { EventRecord } from './event-record';
import type { EventSearchMatch } from './event-search-match';
import { SyncState } from './sync-state';

const day: number = 86_400_000;
/** Later than any event, for a series that never ends. */
const endless: number = 8_640_000_000_000_000;

function bound(text: string, isEnd: boolean): number {
  const instant: number | undefined = parseInstant(text);
  if (instant !== undefined) {
    return instant;
  }
  // A date has no instant until a viewer's zone places it; widen by a day each way so a range
  // query never misses it, and let the expansion decide exactly.
  const date: CivilDate | undefined = parseCivilDate(text);
  const midnight: number = date === undefined ? 0 : Date.UTC(date.year, date.month - 1, date.day);
  return isEnd ? midnight + day : midnight - day;
}

function optionalText(value: SqliteValue | undefined): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

/**
 * The cached and local events. Each row keeps the whole event as checked JSON, with the columns a
 * range query and a sync need beside it.
 */
export class EventStore {
  public constructor(private readonly database: Database) {}

  /**
   * The events that may have an occurrence in a range: those that overlap it, the series that start
   * before it ends and haven't ended before it starts, and the changed occurrences that are in it
   * or replace one that is. Rows saved before these were recorded are always included.
   * @param calendarIds The calendars to look in.
   * @param start The range's start, in milliseconds since the epoch.
   * @param end The range's end.
   * @returns Returns the events.
   */
  public async inRange(
    calendarIds: ReadonlyArray<CalendarId>,
    start: number,
    end: number,
  ): Promise<ReadonlyArray<CalendarEvent>> {
    if (calendarIds.length === 0) {
      return [];
    }
    const placeholders: string = calendarIds.map((): string => '?').join(', ');
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT data FROM calendar_events WHERE calendar_id IN (${placeholders})
        AND ((start_ms < ? AND end_ms > ?)
          OR (is_recurring = 1 AND start_ms < ? AND (series_end_ms IS NULL OR series_end_ms > ?))
          OR (recurrence_id IS NOT NULL AND (original_start_ms IS NULL OR (original_start_ms < ? AND original_start_ms > ?))))`,
      [...calendarIds, end + day, start - day, end + day, start - day, end + day, start - day],
    );
    return this.eventsOf(rows);
  }

  /**
   * The events whose title, location, notes or people match a full-text query, each with the rest
   * of its series, nearest to a moment first (a series is as near as can be while it runs). Those
   * that may still have an occurrence to come and those that have ended are limited apart, so
   * neither crowds out the other.
   * @param calendarIds The calendars to look in.
   * @param query An FTS5 query (from `buildEventSearchQuery`).
   * @param now The moment to be near, in milliseconds since the epoch.
   * @param limit How many events (series counted once) to answer at most on each side of it.
   * @returns Returns the matches.
   */
  public async search(
    calendarIds: ReadonlyArray<CalendarId>,
    query: string,
    now: number,
    limit: number,
  ): Promise<ReadonlyArray<EventSearchMatch>> {
    if (calendarIds.length === 0) {
      return [];
    }
    const placeholders: string = calendarIds.map((): string => '?').join(', ');
    // When a row's last occurrence ends at the latest; rows saved before that was recorded count as endless.
    const reach: string = `COALESCE(e.series_end_ms, CASE WHEN e.is_recurring = 1 THEN ${String(endless)} ELSE e.end_ms END)`;
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `WITH matched AS (
        SELECT e.calendar_id, e.uid, MAX(${reach}) AS reach,
          MIN(CASE WHEN ${reach} < ? THEN ? - ${reach} WHEN e.start_ms > ? THEN e.start_ms - ? ELSE 0 END) AS distance
        FROM calendar_events_fts f
          JOIN calendar_search_keys k ON k.seq = f.rowid
          JOIN calendar_events e ON e.id = k.event_id
        WHERE calendar_events_fts MATCH ? AND e.calendar_id IN (${placeholders})
        GROUP BY e.calendar_id, e.uid
      ),
      chosen AS (
        SELECT * FROM (SELECT * FROM matched WHERE reach > ? ORDER BY distance LIMIT ?)
        UNION ALL
        SELECT * FROM (SELECT * FROM matched WHERE reach <= ? ORDER BY distance LIMIT ?)
      )
      SELECT e.calendar_id, e.uid, e.data, e.start_ms, e.series_end_ms
        FROM chosen c JOIN calendar_events e ON e.uid = c.uid AND e.calendar_id = c.calendar_id
        ORDER BY c.distance, e.calendar_id, e.uid`,
      [now, now, now, now, query, ...calendarIds, now, limit, now, limit],
    );
    return this.matchesOf(rows);
  }

  public async get(id: CalendarEventId): Promise<EventRecord | undefined> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query('SELECT * FROM calendar_events WHERE id = ?', [
      id,
    ]);
    const row: SqliteRow | undefined = rows[0];
    return row === undefined ? undefined : this.recordOf(row);
  }

  public async findByUid(uid: string): Promise<ReadonlyArray<EventRecord>> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query('SELECT * FROM calendar_events WHERE uid = ?', [
      uid,
    ]);
    return this.recordsOf(rows);
  }

  /**
   * Which of some server ids and UIDs a calendar already has rows for (as an event's own id, the
   * id of its series, or its UID), so what a server finds is not shown twice.
   * @param calendarId The calendar.
   * @param keys Server ids and UIDs.
   * @returns Returns those it has.
   */
  public async knownKeys(calendarId: CalendarId, keys: ReadonlyArray<string>): Promise<ReadonlySet<string>> {
    if (keys.length === 0) {
      return new Set<string>();
    }
    const placeholders: string = keys.map((): string => '?').join(', ');
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT remote_id, series_remote_id, uid FROM calendar_events WHERE calendar_id = ?
        AND (remote_id IN (${placeholders}) OR series_remote_id IN (${placeholders}) OR uid IN (${placeholders}))`,
      [calendarId, ...keys, ...keys, ...keys],
    );
    const wanted: ReadonlySet<string> = new Set<string>(keys);
    const known: Set<string> = new Set<string>();
    for (const row of rows) {
      for (const value of [row['remote_id'], row['series_remote_id'], row['uid']]) {
        if (typeof value === 'string' && wanted.has(value)) {
          known.add(value);
        }
      }
    }
    return known;
  }

  /** The series and its changed occurrences: every row with the event's UID in its calendar. */
  public async series(calendarId: CalendarId, uid: string): Promise<ReadonlyArray<EventRecord>> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT * FROM calendar_events WHERE calendar_id = ? AND uid = ? ORDER BY recurrence_id IS NOT NULL, recurrence_id',
      [calendarId, uid],
    );
    return this.recordsOf(rows);
  }

  public async inCalendar(calendarId: CalendarId): Promise<ReadonlyArray<EventRecord>> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT * FROM calendar_events WHERE calendar_id = ? ORDER BY start_ms',
      [calendarId],
    );
    return this.recordsOf(rows);
  }

  public async save(record: EventRecord): Promise<void> {
    await this.database.transaction([this.saveStatement(record)]);
  }

  public async saveAll(
    records: ReadonlyArray<EventRecord>,
    removed: ReadonlyArray<CalendarEventId> = [],
  ): Promise<void> {
    if (records.length === 0 && removed.length === 0) {
      return;
    }
    await this.database.transaction([
      ...removed.map((id: CalendarEventId): SqliteStatement => ({
        sql: 'DELETE FROM calendar_events WHERE id = ?',
        parameters: [id],
      })),
      ...records.map((record: EventRecord): SqliteStatement => this.saveStatement(record)),
    ]);
  }

  public async delete(id: CalendarEventId): Promise<void> {
    await this.database.transaction([{ sql: 'DELETE FROM calendar_events WHERE id = ?', parameters: [id] }]);
  }

  private saveStatement(record: EventRecord): SqliteStatement {
    const event: CalendarEvent = fitEvent(record.event);
    const isRecurring: boolean = event.recurrence !== undefined || (event.recurrenceDates ?? []).length > 0;
    return {
      sql: `INSERT INTO calendar_events
        (id, calendar_id, uid, recurrence_id, remote_id, etag, series_remote_id, data, start_ms, end_ms, is_recurring,
         raw_ics, sync_state, updated_at, series_end_ms, original_start_ms)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT (id) DO UPDATE SET
          calendar_id = excluded.calendar_id, uid = excluded.uid, recurrence_id = excluded.recurrence_id,
          remote_id = excluded.remote_id, etag = excluded.etag, series_remote_id = excluded.series_remote_id,
          data = excluded.data, start_ms = excluded.start_ms, end_ms = excluded.end_ms,
          is_recurring = excluded.is_recurring, raw_ics = excluded.raw_ics, sync_state = excluded.sync_state,
          updated_at = excluded.updated_at, series_end_ms = excluded.series_end_ms,
          original_start_ms = excluded.original_start_ms`,
      parameters: [
        event.id,
        event.calendarId,
        event.uid,
        event.recurrenceId ?? null,
        record.remoteId ?? null,
        record.etag ?? null,
        record.seriesRemoteId ?? null,
        JSON.stringify(event),
        bound(event.start, false),
        bound(event.end, true),
        isRecurring ? 1 : 0,
        record.rawIcs ?? null,
        record.syncState,
        event.updatedAt,
        isRecurring ? (seriesEndOf(event) ?? null) : bound(event.end, true),
        event.recurrenceId === undefined ? null : bound(event.recurrenceId, false),
      ],
    };
  }

  private matchesOf(rows: ReadonlyArray<SqliteRow>): ReadonlyArray<EventSearchMatch> {
    const groups: Map<string, Array<SqliteRow>> = new Map<string, Array<SqliteRow>>();
    for (const row of rows) {
      const key: string = `${String(row['calendar_id'])}\u0000${String(row['uid'])}`;
      const group: Array<SqliteRow> | undefined = groups.get(key);
      if (group === undefined) {
        groups.set(key, [row]);
      } else {
        group.push(row);
      }
    }
    return [...groups.values()].flatMap((group: ReadonlyArray<SqliteRow>): ReadonlyArray<EventSearchMatch> => {
      const events: ReadonlyArray<CalendarEvent> = this.eventsOf(group);
      if (events.length === 0) {
        return [];
      }
      const starts: ReadonlyArray<number> = group.map((row: SqliteRow): number => Number(row['start_ms']));
      const ends: ReadonlyArray<SqliteValue | undefined> = group.map(
        (row: SqliteRow): SqliteValue | undefined => row['series_end_ms'],
      );
      const isEndless: boolean = ends.some((end: SqliteValue | undefined): boolean => typeof end !== 'number');
      return [
        {
          events,
          earliest: Math.min(...starts),
          latest: isEndless ? undefined : Math.max(...ends.map((end: SqliteValue | undefined): number => Number(end))),
        },
      ];
    });
  }

  private eventsOf(rows: ReadonlyArray<SqliteRow>): ReadonlyArray<CalendarEvent> {
    return rows.flatMap((row: SqliteRow): ReadonlyArray<CalendarEvent> => {
      const event: CalendarEvent | undefined = this.eventOf(row['data']);
      return event === undefined ? [] : [event];
    });
  }

  private recordsOf(rows: ReadonlyArray<SqliteRow>): ReadonlyArray<EventRecord> {
    return rows.flatMap((row: SqliteRow): ReadonlyArray<EventRecord> => {
      const record: EventRecord | undefined = this.recordOf(row);
      return record === undefined ? [] : [record];
    });
  }

  private recordOf(row: SqliteRow): EventRecord | undefined {
    const event: CalendarEvent | undefined = this.eventOf(row['data']);
    if (event === undefined) {
      return undefined;
    }
    return {
      event,
      remoteId: optionalText(row['remote_id']),
      etag: optionalText(row['etag']),
      seriesRemoteId: optionalText(row['series_remote_id']),
      rawIcs: optionalText(row['raw_ics']),
      syncState: row['sync_state'] === SyncState.Pending ? SyncState.Pending : SyncState.Synced,
    };
  }

  // Rows are checked on the way out, so a row written by an older Orbit that no longer passes is
  // skipped rather than breaking every view.
  private eventOf(data: SqliteValue | undefined): CalendarEvent | undefined {
    if (typeof data !== 'string') {
      return undefined;
    }
    try {
      const parsed: unknown = JSON.parse(data);
      const result: ZodSafeParseResult<CalendarEvent> = calendarEventSchema.safeParse(parsed);
      return result.success ? result.data : undefined;
    } catch {
      return undefined;
    }
  }
}
