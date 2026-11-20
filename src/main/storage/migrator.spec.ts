import { describe, expect, it } from 'vitest';

import { InProcessDatabase } from './in-process-database';
import { Migrator } from './migrator';
import type { SqliteRow } from './sqlite-row';

describe('Migrator', (): void => {
  it('applies every pending migration in order', async (): Promise<void> => {
    const database: InProcessDatabase = new InProcessDatabase();
    const version: number = await new Migrator(database, [
      { version: 2, description: 'b', statements: ['ALTER TABLE things ADD COLUMN name TEXT'] },
      { version: 1, description: 'a', statements: ['CREATE TABLE things (id INTEGER PRIMARY KEY)'] },
    ]).migrate();
    const rows: ReadonlyArray<SqliteRow> = await database.query('SELECT name FROM things', []);
    expect(version).toBe(2);
    expect(rows).toEqual([]);
  });

  it('skips migrations that were already applied', async (): Promise<void> => {
    const database: InProcessDatabase = new InProcessDatabase();
    const first: Migrator = new Migrator(database, [
      { version: 1, description: 'a', statements: ['CREATE TABLE things (id INTEGER PRIMARY KEY)'] },
    ]);
    await first.migrate();
    await expect(first.migrate()).resolves.toBe(1);
  });

  it('applies a migration added below one already applied', async (): Promise<void> => {
    const database: InProcessDatabase = new InProcessDatabase();
    await new Migrator(database, [
      { version: 200, description: 'mail', statements: ['CREATE TABLE mail (id INTEGER PRIMARY KEY)'] },
    ]).migrate();
    await new Migrator(database, [
      { version: 200, description: 'mail', statements: ['CREATE TABLE mail (id INTEGER PRIMARY KEY)'] },
      { version: 100, description: 'browser', statements: ['CREATE TABLE history (id INTEGER PRIMARY KEY)'] },
    ]).migrate();
    await expect(database.query('SELECT COUNT(*) AS count FROM history', [])).resolves.toEqual([{ count: 0 }]);
  });
});
