import type { Database } from './database';
import type { Migration } from './migration';
import type { SqliteRow } from './sqlite-row';
import type { SqliteStatement } from './sqlite-statement';

/**
 * Brings the database up to the latest layout, applying each pending migration in its own
 * transaction together with the record that it was applied.
 */
export class Migrator {
  public constructor(
    private readonly database: Database,
    private readonly migrations: ReadonlyArray<Migration>,
  ) {}

  public async migrate(): Promise<number> {
    await this.database.transaction([
      {
        sql: 'CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL)',
        parameters: [],
      },
    ]);
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT COALESCE(MAX(version), 0) AS version FROM schema_migrations',
      [],
    );
    let current: number = Number(rows[0]?.['version'] ?? 0);
    const pending: ReadonlyArray<Migration> = [...this.migrations]
      .filter((migration: Migration): boolean => migration.version > current)
      .sort((left: Migration, right: Migration): number => left.version - right.version);
    for (const migration of pending) {
      await this.database.transaction([
        ...migration.statements.map((sql: string): SqliteStatement => ({ sql, parameters: [] })),
        {
          sql: 'INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)',
          parameters: [migration.version, new Date().toISOString()],
        },
      ]);
      current = migration.version;
    }
    return current;
  }
}
