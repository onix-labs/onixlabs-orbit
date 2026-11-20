import type { Migration } from '../migration';

/**
 * The core migrations: settings and secrets. Each part keeps its own migrations in its module, in
 * its own range of versions:
 *
 * | Versions | Part |
 * |---|---|
 * | 1–99 | Core |
 * | 100–199 | Browser and app dock |
 * | 200–299 | Mail |
 * | 300–399 | Calendar |
 * | 400–499 | To-dos |
 * | 500–599 | Notes |
 * | 600–699 | AI engine and agents |
 * | 700–799 | Downloads |
 */
export const orbitMigrations: ReadonlyArray<Migration> = [
  {
    version: 1,
    description: 'Settings and secrets',
    statements: [
      'CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)',
      'CREATE TABLE secrets (name TEXT PRIMARY KEY, value BLOB NOT NULL)',
    ],
  },
];
