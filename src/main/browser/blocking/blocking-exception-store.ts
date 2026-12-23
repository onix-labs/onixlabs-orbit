import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';
import { textOf } from '../storage/text-of';

/**
 * The sites the user turned ad and tracker blocking off for, by host, in SQLite (migration 112)
 * and in memory, so every request is answered without waiting.
 */
export class BlockingExceptionStore {
  private readonly hosts: Set<string> = new Set<string>();

  public constructor(
    private readonly database: Database,
    private readonly profileId: string,
  ) {}

  /** The sites, in order. */
  public get sites(): ReadonlyArray<string> {
    return [...this.hosts].sort((left: string, right: string): number => left.localeCompare(right));
  }

  public has(host: string): boolean {
    return this.hosts.has(host.toLowerCase());
  }

  public async load(): Promise<void> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT host FROM browser_blocking_exceptions WHERE profile_id = ?',
      [this.profileId],
    );
    this.hosts.clear();
    for (const row of rows) {
      this.hosts.add(textOf(row, 'host'));
    }
  }

  /** Turns blocking off for a site. */
  public async add(host: string): Promise<void> {
    const key: string = host.toLowerCase();
    this.hosts.add(key);
    await this.database.transaction([
      {
        sql: 'INSERT INTO browser_blocking_exceptions (profile_id, host) VALUES (?, ?) ON CONFLICT (profile_id, host) DO NOTHING',
        parameters: [this.profileId, key],
      },
    ]);
  }

  /** Turns blocking back on for a site. */
  public async remove(host: string): Promise<void> {
    const key: string = host.toLowerCase();
    this.hosts.delete(key);
    await this.database.transaction([
      {
        sql: 'DELETE FROM browser_blocking_exceptions WHERE profile_id = ? AND host = ?',
        parameters: [this.profileId, key],
      },
    ]);
  }
}
