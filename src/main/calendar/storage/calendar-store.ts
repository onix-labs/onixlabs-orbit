import type { AccountId } from '@shared/accounts/account-id';
import { isAccountId } from '@shared/accounts/is-account-id';
import { CalendarColor } from '@shared/calendar/models/calendar-color';
import type { CalendarId } from '@shared/calendar/models/calendar-id';
import { CalendarSourceKind } from '@shared/calendar/models/calendar-source-kind';
import { isCalendarId } from '@shared/calendar/models/is-calendar-id';

import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';
import type { SqliteValue } from '../../storage/sqlite-value';
import type { CalendarRecord } from './calendar-record';

const colors: ReadonlySet<string> = new Set<string>(Object.values(CalendarColor));
const sources: ReadonlySet<string> = new Set<string>(Object.values(CalendarSourceKind));

function isColor(value: string): value is CalendarColor {
  return colors.has(value);
}

function isSource(value: string): value is CalendarSourceKind {
  return sources.has(value);
}

function optionalText(value: SqliteValue | undefined): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

function nullable(value: string | undefined): string | null {
  return value ?? null;
}

/**
 * The calendars table.
 */
export class CalendarStore {
  public constructor(private readonly database: Database) {}

  public async list(): Promise<ReadonlyArray<CalendarRecord>> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT * FROM calendar_calendars ORDER BY sort_order, name',
      [],
    );
    return rows.flatMap((row: SqliteRow): ReadonlyArray<CalendarRecord> => {
      const record: CalendarRecord | undefined = this.recordOf(row);
      return record === undefined ? [] : [record];
    });
  }

  public async get(id: CalendarId): Promise<CalendarRecord | undefined> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query('SELECT * FROM calendar_calendars WHERE id = ?', [
      id,
    ]);
    const row: SqliteRow | undefined = rows[0];
    return row === undefined ? undefined : this.recordOf(row);
  }

  public async save(record: CalendarRecord): Promise<void> {
    await this.database.transaction([
      {
        sql: `INSERT INTO calendar_calendars
          (id, source, account_id, remote_id, name, color, is_visible, is_read_only, sync_token, last_synced_at,
           sync_error, sort_order, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT (id) DO UPDATE SET
            name = excluded.name, color = excluded.color, is_visible = excluded.is_visible,
            is_read_only = excluded.is_read_only, sync_token = excluded.sync_token,
            last_synced_at = excluded.last_synced_at, sync_error = excluded.sync_error,
            sort_order = excluded.sort_order, remote_id = excluded.remote_id`,
        parameters: [
          record.id,
          record.source,
          nullable(record.accountId),
          nullable(record.remoteId),
          record.name,
          record.color,
          record.isVisible ? 1 : 0,
          record.isReadOnly ? 1 : 0,
          nullable(record.syncToken),
          nullable(record.lastSyncedAt),
          nullable(record.syncError),
          record.sortOrder,
          new Date().toISOString(),
        ],
      },
    ]);
  }

  /**
   * Removes a calendar with its cached events and pending changes.
   * @param id The calendar.
   */
  public async delete(id: CalendarId): Promise<void> {
    await this.database.transaction([
      { sql: 'DELETE FROM calendar_outbox WHERE calendar_id = ?', parameters: [id] },
      { sql: 'DELETE FROM calendar_events WHERE calendar_id = ?', parameters: [id] },
      { sql: 'DELETE FROM calendar_calendars WHERE id = ?', parameters: [id] },
    ]);
  }

  private recordOf(row: SqliteRow): CalendarRecord | undefined {
    const id: SqliteValue | undefined = row['id'];
    const source: string = String(row['source']);
    const color: string = String(row['color']);
    const accountId: SqliteValue | undefined = row['account_id'];
    if (!isCalendarId(id) || !isSource(source)) {
      return undefined;
    }
    const account: AccountId | undefined = isAccountId(accountId) ? accountId : undefined;
    return {
      id,
      source,
      accountId: account,
      remoteId: optionalText(row['remote_id']),
      name: String(row['name']),
      color: isColor(color) ? color : CalendarColor.Blue,
      isVisible: Number(row['is_visible']) === 1,
      isReadOnly: Number(row['is_read_only']) === 1,
      syncToken: optionalText(row['sync_token']),
      lastSyncedAt: optionalText(row['last_synced_at']),
      syncError: optionalText(row['sync_error']),
      sortOrder: Number(row['sort_order']),
    };
  }
}
