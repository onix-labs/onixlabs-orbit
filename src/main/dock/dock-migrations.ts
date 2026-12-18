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
  {
    version: 151,
    description: 'Docked WhatsApp uses Chrome’s identity',
    // Apps docked before the built-in site rules reached the dock kept Orbit's identity, which
    // WhatsApp Web refuses. Only apps still on the default are changed; a user's choice stays.
    statements: [
      `UPDATE dock_apps SET user_agent = 'chrome'
        WHERE user_agent = 'orbit' AND (home_url LIKE 'https://web.whatsapp.com/%' OR home_url = 'https://web.whatsapp.com')`,
    ],
  },
  {
    version: 152,
    description: 'Docked apps keep their zoom',
    statements: ['ALTER TABLE dock_apps ADD COLUMN zoom_factor REAL NOT NULL DEFAULT 1'],
  },
  {
    version: 153,
    description: 'Docked apps remember which icon the user chose',
    // An app with a chosen picture keeps it; every other app takes the site's sharp icon, as before.
    // `has_chosen_icon` stays, kept in step, so an older Orbit still reads the rows rightly.
    statements: [
      "ALTER TABLE dock_apps ADD COLUMN icon_source TEXT NOT NULL DEFAULT 'app-icon'",
      "UPDATE dock_apps SET icon_source = 'chosen' WHERE has_chosen_icon <> 0",
    ],
  },
  {
    version: 154,
    description: 'Docked apps remember which signal their unread count follows',
    // Every app keeps today's rule (the title or badge, else notifications) until the user picks one.
    statements: ["ALTER TABLE dock_apps ADD COLUMN unread_source TEXT NOT NULL DEFAULT 'automatic'"],
  },
];
