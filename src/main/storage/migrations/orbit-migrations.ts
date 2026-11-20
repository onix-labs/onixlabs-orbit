import type { Migration } from '../migration';

/**
 * Every migration of Orbit's database, oldest first.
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
