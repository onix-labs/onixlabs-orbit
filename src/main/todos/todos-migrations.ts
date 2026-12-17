import type { Migration } from '../storage/migration';

/**
 * The to-dos part's tables, in its range of versions (400–499).
 *
 * - `todos.field_times` records when each field last changed, so a sync can take the newer side
 *   field by field (last writer wins per field).
 * - `todo_changes` is the local change log a linked list pushes from; `todo_remote_items` maps
 *   Orbit's to-dos to the linked service's.
 * - `todo_list_links.list_id` is the primary key, so a list can never be linked to two services.
 * - `todo_remote_items.base` is the to-do's fields as Orbit and the service last agreed on them, so
 *   a sync can tell which side changed a field without comparing two computers' clocks.
 * - `todos.start_date` is the day a to-do becomes relevant; it is Orbit's own and never synced.
 * - `todo_sections` are headings inside a list, and `todos.section_id` the one a to-do sits under;
 *   both are Orbit's own and never synced.
 */
export const todosMigrations: ReadonlyArray<Migration> = [
  {
    version: 400,
    description: 'To-do lists, to-dos, links to outside services and the change log',
    statements: [
      `CREATE TABLE todo_lists (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        colour TEXT NOT NULL,
        icon TEXT NOT NULL,
        sort_order REAL NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      `CREATE TABLE todos (
        id TEXT PRIMARY KEY,
        list_id TEXT NOT NULL REFERENCES todo_lists (id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        notes TEXT NOT NULL,
        due_date TEXT,
        due_time TEXT,
        due_time_zone TEXT,
        reminder_at TEXT,
        repeat_rule TEXT,
        priority TEXT NOT NULL,
        is_flagged INTEGER NOT NULL,
        completed_at TEXT,
        is_archived INTEGER NOT NULL,
        sort_order REAL NOT NULL,
        tags TEXT NOT NULL,
        steps TEXT NOT NULL,
        field_times TEXT NOT NULL,
        reminder_fired_at TEXT,
        due_posted_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      'CREATE INDEX todos_by_list ON todos (list_id, sort_order)',
      `CREATE TABLE todo_list_links (
        list_id TEXT PRIMARY KEY REFERENCES todo_lists (id) ON DELETE CASCADE,
        service TEXT NOT NULL,
        account_id TEXT,
        remote_list_id TEXT NOT NULL,
        remote_list_name TEXT NOT NULL,
        sync_token TEXT,
        linked_at TEXT NOT NULL,
        last_synced_at TEXT,
        last_error TEXT,
        UNIQUE (service, remote_list_id)
      )`,
      `CREATE TABLE todo_remote_items (
        list_id TEXT NOT NULL REFERENCES todo_lists (id) ON DELETE CASCADE,
        todo_id TEXT NOT NULL,
        remote_id TEXT NOT NULL,
        PRIMARY KEY (list_id, todo_id),
        UNIQUE (list_id, remote_id)
      )`,
      `CREATE TABLE todo_changes (
        seq INTEGER PRIMARY KEY AUTOINCREMENT,
        list_id TEXT NOT NULL,
        todo_id TEXT NOT NULL,
        remote_id TEXT,
        is_deleted INTEGER NOT NULL,
        changed_at TEXT NOT NULL
      )`,
      'CREATE INDEX todo_changes_by_list ON todo_changes (list_id, seq)',
    ],
  },
  {
    version: 401,
    description: 'To-dos: the part’s own settings, such as default reminders',
    statements: ['CREATE TABLE todo_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)'],
  },
  {
    version: 402,
    description: 'To-dos: what each linked to-do held when Orbit and its service last agreed',
    statements: ['ALTER TABLE todo_remote_items ADD COLUMN base TEXT'],
  },
  {
    version: 403,
    description: 'To-dos: the email or web page each was made from',
    statements: ['ALTER TABLE todos ADD COLUMN source TEXT'],
  },
  {
    version: 404,
    description: 'To-dos: the day each to-do becomes relevant',
    statements: ['ALTER TABLE todos ADD COLUMN start_date TEXT'],
  },
  {
    version: 405,
    description: 'To-dos: sections inside a list',
    statements: [
      `CREATE TABLE todo_sections (
        id TEXT PRIMARY KEY,
        list_id TEXT NOT NULL REFERENCES todo_lists (id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        sort_order REAL NOT NULL,
        is_folded INTEGER NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      'CREATE INDEX todo_sections_by_list ON todo_sections (list_id, sort_order)',
      'ALTER TABLE todos ADD COLUMN section_id TEXT',
    ],
  },
  {
    version: 406,
    description: 'To-dos: files attached to each, kept in the store notes use (local only, never synced)',
    statements: [
      `CREATE TABLE todo_attachments (
        todo_id TEXT NOT NULL,
        attachment_id TEXT NOT NULL,
        file_name TEXT NOT NULL,
        media_type TEXT NOT NULL,
        size INTEGER NOT NULL,
        added_at TEXT NOT NULL,
        PRIMARY KEY (todo_id, attachment_id)
      )`,
      'CREATE INDEX todo_attachments_by_attachment ON todo_attachments (attachment_id)',
    ],
  },
];
