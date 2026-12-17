import type { Migration } from '../../storage/migration';

/**
 * The indexed columns of an event's JSON, as SQL: its title, location and notes, and the names and
 * addresses of its organiser and attendees as one text. Migration 305 is built from it, so like a
 * released migration it is never edited; a change to what is indexed is a new migration.
 * @param data The column (or trigger row) holding the event's JSON.
 * @returns Returns the four expressions, comma-separated.
 */
function searchText(data: string): string {
  return `json_extract(${data}, '$.title'), json_extract(${data}, '$.location'), json_extract(${data}, '$.notes'),
    trim(coalesce(json_extract(${data}, '$.organizer.name'), '') || ' ' || coalesce(json_extract(${data}, '$.organizer.email'), '') || ' ' ||
      coalesce((SELECT group_concat(coalesce(json_extract(a.value, '$.name'), '') || ' ' || coalesce(json_extract(a.value, '$.email'), ''), ' ')
        FROM json_each(${data}, '$.attendees') a), ''))`;
}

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
  {
    version: 305,
    description: 'Search: a full-text index of every event’s title, location, notes and people',
    statements: [
      // Events are keyed by text, so each gets an integer key of its own for the index's row id
      // (a table's hidden row id may change when SQLite vacuums; an INTEGER PRIMARY KEY never does).
      `CREATE TABLE calendar_search_keys (
        seq INTEGER PRIMARY KEY AUTOINCREMENT,
        event_id TEXT NOT NULL UNIQUE
      )`,
      "CREATE VIRTUAL TABLE calendar_events_fts USING fts5(title, location, notes, people, tokenize = 'porter unicode61 remove_diacritics 2')",
      // Triggers keep the index in step with every way a row is written or removed: saves, syncs,
      // and a calendar's events going with it.
      `CREATE TRIGGER calendar_events_search_insert AFTER INSERT ON calendar_events BEGIN
        INSERT OR IGNORE INTO calendar_search_keys (event_id) VALUES (new.id);
        DELETE FROM calendar_events_fts WHERE rowid = (SELECT seq FROM calendar_search_keys WHERE event_id = new.id);
        INSERT INTO calendar_events_fts (rowid, title, location, notes, people)
          SELECT seq, ${searchText('new.data')} FROM calendar_search_keys WHERE event_id = new.id;
      END`,
      `CREATE TRIGGER calendar_events_search_update AFTER UPDATE OF data ON calendar_events BEGIN
        DELETE FROM calendar_events_fts WHERE rowid = (SELECT seq FROM calendar_search_keys WHERE event_id = new.id);
        INSERT INTO calendar_events_fts (rowid, title, location, notes, people)
          SELECT seq, ${searchText('new.data')} FROM calendar_search_keys WHERE event_id = new.id;
      END`,
      `CREATE TRIGGER calendar_events_search_delete AFTER DELETE ON calendar_events BEGIN
        DELETE FROM calendar_events_fts WHERE rowid = (SELECT seq FROM calendar_search_keys WHERE event_id = old.id);
        DELETE FROM calendar_search_keys WHERE event_id = old.id;
      END`,
      'INSERT INTO calendar_search_keys (event_id) SELECT id FROM calendar_events',
      `INSERT INTO calendar_events_fts (rowid, title, location, notes, people)
        SELECT k.seq, ${searchText('e.data')} FROM calendar_events e JOIN calendar_search_keys k ON k.event_id = e.id`,
    ],
  },
  {
    version: 306,
    description: 'Each account’s category list (Outlook’s categories and their colours)',
    statements: [
      `CREATE TABLE calendar_category_lists (
        account_id TEXT PRIMARY KEY,
        outcome TEXT NOT NULL,
        categories TEXT NOT NULL,
        fetched_at INTEGER NOT NULL
      )`,
    ],
  },
];
