import type { Migration } from '../storage/migration';

const sqlNow: string = "strftime('%Y-%m-%dT%H:%M:%fZ', 'now')";
const meetingNotes: string = [
  '# Meeting: {{today}}',
  '',
  '**Who:**',
  '',
  '## Agenda',
  '',
  '- ',
  '',
  '## Notes',
  '',
  '## Actions',
  '',
  '- [ ] ',
  '',
].join('\n');
const dailyLog: string = ['# {{today}}', '', '## Plan', '', '- [ ] ', '', '## Notes', '', '## Done', ''].join('\n');

/** A text as an SQL literal, for the few rows a migration starts a table with. */
function sqlText(text: string): string {
  return `'${text.replaceAll("'", "''")}'`;
}

/**
 * The notes part's migrations (versions 500–599). Released migrations are never edited.
 *
 * - `notes.seq` is an integer key of its own so the search index can use it as its row id: a
 *   table's hidden row id may change when SQLite vacuums, an `INTEGER PRIMARY KEY` never does.
 * - Tags are kept as a JSON array on the note and queried with `json_each`, which is plenty for
 *   one person's notes and keeps each note one row.
 * - `notes_links` holds the titles each note links to with `[[…]]`, by their `titleKey`, so
 *   backlinks are one indexed lookup.
 * - `linked_service` and `linked_reference` are where a notebook will record the one outside
 *   service it is linked to (the plan's "one outside service per notebook"); unused for now.
 * - Search uses FTS5, which the SQLite inside Node 24 (and so Electron 45) is built with.
 * - `notes_mirror` is the one folder the plain-file copy goes to (a single row), and
 *   `notes_mirror_files` every file Orbit wrote there with its content's hash, so only those are
 *   ever rewritten or removed.
 * - `notes_links.target_id` is the note a link points at, found by title when the link is first
 *   written (or chosen among notes with one title) and kept after: renaming the note leaves its
 *   links attached, and the text `[[Title]]` in each linking note is brought up to date.
 * - `notes_templates` holds the shapes new notes can start from, unique by name regardless of case
 *   (`name_key`), with `{{date}}`, `{{today}}` and `{{time}}` filled in when a note is made.
 * - `notes_daily` is each day's daily note, by the day on this computer's clock (2026-12-12), made
 *   from the one template marked `is_daily` (or a plain dated note when none is).
 */
export const notesMigrations: ReadonlyArray<Migration> = [
  {
    version: 500,
    description: 'Notes: notebooks, notes, links, revisions, attachments and search',
    statements: [
      `CREATE TABLE notes_notebooks (
        id TEXT PRIMARY KEY,
        parent_id TEXT,
        name TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        linked_service TEXT,
        linked_reference TEXT
      )`,
      'CREATE INDEX notes_notebooks_by_parent ON notes_notebooks (parent_id)',
      `CREATE TABLE notes (
        seq INTEGER PRIMARY KEY AUTOINCREMENT,
        id TEXT NOT NULL UNIQUE,
        notebook_id TEXT,
        custom_title TEXT NOT NULL,
        title TEXT NOT NULL,
        title_key TEXT NOT NULL,
        body TEXT NOT NULL,
        preview TEXT NOT NULL,
        word_count INTEGER NOT NULL,
        tags TEXT NOT NULL,
        is_pinned INTEGER NOT NULL,
        state TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        trashed_at TEXT
      )`,
      'CREATE INDEX notes_by_notebook ON notes (notebook_id)',
      'CREATE INDEX notes_by_title_key ON notes (title_key)',
      'CREATE INDEX notes_by_state ON notes (state, updated_at)',
      `CREATE TABLE notes_links (
        source_id TEXT NOT NULL,
        target_key TEXT NOT NULL,
        PRIMARY KEY (source_id, target_key)
      )`,
      'CREATE INDEX notes_links_by_target ON notes_links (target_key)',
      `CREATE TABLE notes_revisions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        note_id TEXT NOT NULL,
        custom_title TEXT NOT NULL,
        title TEXT NOT NULL,
        body TEXT NOT NULL,
        word_count INTEGER NOT NULL,
        created_at TEXT NOT NULL
      )`,
      'CREATE INDEX notes_revisions_by_note ON notes_revisions (note_id, id)',
      `CREATE TABLE notes_attachments (
        id TEXT PRIMARY KEY,
        file_name TEXT NOT NULL,
        media_type TEXT NOT NULL,
        size INTEGER NOT NULL,
        created_at TEXT NOT NULL
      )`,
      "CREATE VIRTUAL TABLE notes_fts USING fts5(title, body, tags, tokenize = 'porter unicode61 remove_diacritics 2')",
    ],
  },
  {
    version: 501,
    description: 'Notes: the plain-file copy kept in a folder the user chose',
    statements: [
      `CREATE TABLE notes_mirror (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        folder TEXT NOT NULL,
        real_path TEXT NOT NULL,
        last_synced_at TEXT,
        last_error TEXT,
        note_count INTEGER NOT NULL DEFAULT 0
      )`,
      'CREATE TABLE notes_mirror_files (path TEXT PRIMARY KEY, hash TEXT NOT NULL)',
    ],
  },
  {
    version: 502,
    description: 'Notes: links keep the note they point at, so renaming it can never break them',
    statements: [
      'ALTER TABLE notes_links ADD COLUMN target_id TEXT',
      'CREATE INDEX notes_links_by_target_id ON notes_links (target_id)',
      `UPDATE notes_links SET target_id = (
        SELECT n.id FROM notes n WHERE n.title_key = notes_links.target_key AND n.state != 'trashed'
        AND n.id != notes_links.source_id ORDER BY n.state = 'active' DESC, n.updated_at DESC LIMIT 1
      )`,
    ],
  },
  {
    version: 503,
    description: 'Notes: templates for new notes, starting with meeting notes and a daily log',
    statements: [
      `CREATE TABLE notes_templates (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        name_key TEXT NOT NULL UNIQUE,
        title TEXT NOT NULL,
        body TEXT NOT NULL,
        tags TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      `INSERT INTO notes_templates (name, name_key, title, body, tags, created_at, updated_at) VALUES
        ('Meeting notes', 'meeting notes', '', ${sqlText(meetingNotes)}, '["meeting"]', ${sqlNow}, ${sqlNow}),
        ('Daily log', 'daily log', '', ${sqlText(dailyLog)}, '["daily"]', ${sqlNow}, ${sqlNow})`,
    ],
  },
  {
    version: 504,
    description: 'Notes: the daily note, made each day from the template chosen for it',
    statements: [
      'ALTER TABLE notes_templates ADD COLUMN is_daily INTEGER NOT NULL DEFAULT 0',
      "UPDATE notes_templates SET is_daily = 1 WHERE name_key = 'daily log'",
      'CREATE TABLE notes_daily (day TEXT PRIMARY KEY, note_id TEXT NOT NULL)',
    ],
  },
];
