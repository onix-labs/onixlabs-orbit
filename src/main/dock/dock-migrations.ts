import type { Migration } from '../storage/migration';

/**
 * The app dock's migrations, in versions 150–199 (the browser has 100–149).
 */
export const dockMigrations: ReadonlyArray<Migration> = [
  {
    version: 150,
    description: 'Docked apps',
    statements: [
      `CREATE TABLE dock_apps (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        home_url TEXT NOT NULL,
        icon_url TEXT,
        has_chosen_icon INTEGER NOT NULL DEFAULT 0,
        partition TEXT NOT NULL UNIQUE,
        is_muted INTEGER NOT NULL DEFAULT 0,
        position INTEGER NOT NULL,
        user_agent TEXT NOT NULL DEFAULT 'orbit'
      )`,
    ],
  },
];
