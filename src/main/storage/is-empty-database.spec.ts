import { describe, expect, it } from 'vitest';

import { InProcessDatabase } from './in-process-database';
import { isEmptyDatabase } from './is-empty-database';
import { orbitMigrations } from './migrations/orbit-migrations';
import { Migrator } from './migrator';

describe('isEmptyDatabase', (): void => {
  it('tells a first start from a database already laid out', async (): Promise<void> => {
    const database: InProcessDatabase = new InProcessDatabase();
    await expect(isEmptyDatabase(database)).resolves.toBe(true);
    await new Migrator(database, orbitMigrations).migrate();
    await expect(isEmptyDatabase(database)).resolves.toBe(false);
  });
});
