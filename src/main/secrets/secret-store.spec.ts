import { beforeEach, describe, expect, it } from 'vitest';

import { InProcessDatabase } from '../storage/in-process-database';
import { orbitMigrations } from '../storage/migrations/orbit-migrations';
import { Migrator } from '../storage/migrator';
import type { SqliteRow } from '../storage/sqlite-row';
import { SecretStorageUnavailableError } from './secret-storage-unavailable-error';
import { SecretStore } from './secret-store';
import { StringEncryption } from './string-encryption';

class MaskingEncryption extends StringEncryption {
  public constructor(private readonly available: boolean) {
    super();
  }

  public async isAvailable(): Promise<boolean> {
    return Promise.resolve(this.available);
  }

  public async encrypt(plainText: string): Promise<Uint8Array> {
    return Promise.resolve(this.mask(new TextEncoder().encode(plainText)));
  }

  public async decrypt(cipherText: Uint8Array): Promise<string> {
    return Promise.resolve(new TextDecoder().decode(this.mask(cipherText)));
  }

  private mask(bytes: Uint8Array): Uint8Array {
    return bytes.map((byte: number): number => byte ^ 0x5a);
  }
}

describe('SecretStore', (): void => {
  let database: InProcessDatabase;

  beforeEach(async (): Promise<void> => {
    database = new InProcessDatabase();
    await new Migrator(database, orbitMigrations).migrate();
  });

  it('reads back a saved secret', async (): Promise<void> => {
    const store: SecretStore = new SecretStore(database, new MaskingEncryption(true));
    await store.save('ai:claude', 'sk-secret');
    await expect(store.read('ai:claude')).resolves.toBe('sk-secret');
  });

  it('never writes the secret in the clear', async (): Promise<void> => {
    await new SecretStore(database, new MaskingEncryption(true)).save('ai:claude', 'sk-secret');
    const rows: ReadonlyArray<SqliteRow> = await database.query('SELECT value FROM secrets', []);
    const value: unknown = rows[0]?.['value'];
    expect(value).toBeInstanceOf(Uint8Array);
    expect(value instanceof Uint8Array ? new TextDecoder().decode(value) : '').not.toContain('sk-secret');
  });

  it('refuses to save when the computer cannot encrypt', async (): Promise<void> => {
    const store: SecretStore = new SecretStore(database, new MaskingEncryption(false));
    await expect(store.save('ai:claude', 'sk-secret')).rejects.toBeInstanceOf(SecretStorageUnavailableError);
  });
});
