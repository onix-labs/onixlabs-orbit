import type { Database } from '../storage/database';
import type { SqliteRow } from '../storage/sqlite-row';
import { SecretStorageUnavailableError } from './secret-storage-unavailable-error';
import type { StringEncryption } from './string-encryption';

/**
 * Keys, tokens and passwords, encrypted with the operating system's key before they reach the
 * database. Secrets never leave the main process.
 */
export class SecretStore {
  public constructor(
    private readonly database: Database,
    private readonly encryption: StringEncryption,
  ) {}

  public async save(name: string, secret: string): Promise<void> {
    if (!(await this.encryption.isAvailable())) {
      throw new SecretStorageUnavailableError();
    }
    await this.database.transaction([
      {
        sql: 'INSERT INTO secrets (name, value) VALUES (?, ?) ON CONFLICT (name) DO UPDATE SET value = excluded.value',
        parameters: [name, await this.encryption.encrypt(secret)],
      },
    ]);
  }

  public async read(name: string): Promise<string | undefined> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query('SELECT value FROM secrets WHERE name = ?', [
      name,
    ]);
    const value: unknown = rows[0]?.['value'];
    if (!(value instanceof Uint8Array) || !(await this.encryption.isAvailable())) {
      return undefined;
    }
    return this.encryption.decrypt(value);
  }

  public async delete(name: string): Promise<void> {
    await this.database.transaction([{ sql: 'DELETE FROM secrets WHERE name = ?', parameters: [name] }]);
  }
}
