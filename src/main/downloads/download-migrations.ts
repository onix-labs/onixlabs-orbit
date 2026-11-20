import type { Migration } from '../storage/migration';

/**
 * The downloads part's migrations, in versions 700–799.
 */
export const downloadMigrations: ReadonlyArray<Migration> = [
  {
    version: 700,
    description: 'Download history and download settings',
    statements: [
      `CREATE TABLE downloads (
        id TEXT PRIMARY KEY,
        url TEXT NOT NULL,
        url_chain TEXT NOT NULL,
        page_url TEXT,
        file_name TEXT NOT NULL,
        save_path TEXT NOT NULL,
        partial_path TEXT NOT NULL,
        mime_type TEXT NOT NULL,
        total_bytes INTEGER NOT NULL,
        received_bytes INTEGER NOT NULL,
        state TEXT NOT NULL,
        etag TEXT NOT NULL,
        last_modified TEXT NOT NULL,
        is_dangerous INTEGER NOT NULL,
        session_label TEXT NOT NULL,
        started_at INTEGER NOT NULL,
        finished_at INTEGER
      )`,
      'CREATE INDEX downloads_by_start ON downloads (started_at)',
      'CREATE TABLE download_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)',
    ],
  },
];
