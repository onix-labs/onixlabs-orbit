import { mailMigrations } from '../mail/mail-migrations';
import { InProcessDatabase } from '../storage/in-process-database';
import { orbitMigrations } from '../storage/migrations/orbit-migrations';
import { Migrator } from '../storage/migrator';

/**
 * An in-memory database with the core and mail migrations applied, for tests.
 * @returns Returns the database.
 */
export async function createMailTestDatabase(): Promise<InProcessDatabase> {
  const database: InProcessDatabase = new InProcessDatabase();
  await new Migrator(database, [...orbitMigrations, ...mailMigrations]).migrate();
  return database;
}
