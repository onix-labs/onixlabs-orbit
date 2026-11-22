import type { Migration } from '../../storage/migration';

/**
 * The calendar's tables, in versions 300–399.
 */
export const calendarMigrations: ReadonlyArray<Migration> = [
  {
    version: 300,
    description: 'Calendars, cached events, the outbox and calendar settings',
    statements: [
      `CREATE TABLE calendar_calendars (
        id TEXT PRIMARY KEY,
        source TEXT NOT NULL,
        account_id TEXT,
        remote_id TEXT,
        name TEXT NOT NULL,
        color TEXT NOT NULL,
        is_visible INTEGER NOT NULL DEFAULT 1,
        is_read_only INTEGER NOT NULL DEFAULT 0,
        sync_token TEXT,
        last_synced_at TEXT,
        sync_error TEXT,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      )`,
      'CREATE UNIQUE INDEX calendar_calendars_remote ON calendar_calendars (account_id, remote_id)',
      `CREATE TABLE calendar_events (
        id TEXT PRIMARY KEY,
        calendar_id TEXT NOT NULL REFERENCES calendar_calendars (id) ON DELETE CASCADE,
        uid TEXT NOT NULL,
        recurrence_id TEXT,
        remote_id TEXT,
        etag TEXT,
        series_remote_id TEXT,
        data TEXT NOT NULL,
        start_ms INTEGER NOT NULL,
        end_ms INTEGER NOT NULL,
        is_recurring INTEGER NOT NULL,
        raw_ics TEXT,
        sync_state TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      'CREATE INDEX calendar_events_range ON calendar_events (calendar_id, start_ms, end_ms)',
      'CREATE INDEX calendar_events_uid ON calendar_events (uid)',
      'CREATE INDEX calendar_events_remote ON calendar_events (calendar_id, remote_id)',
      `CREATE TABLE calendar_outbox (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        calendar_id TEXT NOT NULL,
        event_id TEXT NOT NULL,
        operation TEXT NOT NULL,
        payload TEXT NOT NULL,
        attempts INTEGER NOT NULL DEFAULT 0,
        last_error TEXT,
        created_at TEXT NOT NULL
      )`,
      'CREATE TABLE calendar_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)',
      'CREATE TABLE calendar_seen_invitations (uid TEXT PRIMARY KEY, seen_at TEXT NOT NULL)',
      `CREATE TABLE calendar_reminders (
        reminder_key TEXT PRIMARY KEY,
        fired_at TEXT,
        snoozed_until INTEGER
      )`,
    ],
  },
  {
    version: 301,
    description: 'Changes that could not be sent, kept for the user to settle',
    statements: [
      `CREATE TABLE calendar_unsent (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        kind TEXT NOT NULL,
        calendar_id TEXT NOT NULL REFERENCES calendar_calendars (id) ON DELETE CASCADE,
        event_id TEXT NOT NULL,
        operation TEXT NOT NULL,
        payload TEXT NOT NULL,
        event_data TEXT,
        message TEXT NOT NULL,
        created_at TEXT NOT NULL
      )`,
    ],
  },
  {
    version: 302,
    description: 'When each series ends and which occurrence each change replaces, so a range reads only what it shows',
    statements: [
      'ALTER TABLE calendar_events ADD COLUMN series_end_ms INTEGER',
      'ALTER TABLE calendar_events ADD COLUMN original_start_ms INTEGER',
      'CREATE INDEX calendar_events_original ON calendar_events (calendar_id, original_start_ms)',
    ],
  },
  {
    version: 303,
    description: 'Spans fetched beyond the usual window, as the user went to them',
    statements: [
      `CREATE TABLE calendar_fetched_ranges (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        calendar_id TEXT NOT NULL REFERENCES calendar_calendars (id) ON DELETE CASCADE,
        start_ms INTEGER NOT NULL,
        end_ms INTEGER NOT NULL,
        fetched_at INTEGER NOT NULL
      )`,
      'CREATE INDEX calendar_fetched_ranges_calendar ON calendar_fetched_ranges (calendar_id, start_ms)',
    ],
  },
  {
    version: 304,
    description: 'Reminders missed while Orbit was away, and those the user dismissed',
    statements: [
      'ALTER TABLE calendar_reminders ADD COLUMN was_missed INTEGER NOT NULL DEFAULT 0',
      'ALTER TABLE calendar_reminders ADD COLUMN dismissed_at INTEGER',
    ],
  },
];
