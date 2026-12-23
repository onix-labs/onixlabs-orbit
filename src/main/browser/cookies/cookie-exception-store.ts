import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';
import { textOf } from '../storage/text-of';

/**
 * The sites (by host) where the user lets other sites' cookies through while they are blocked, in
 * SQLite (migration 114) and in memory, so every request is answered without waiting.
 */
export class CookieExceptionStore {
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
      'SELECT host FROM browser_cookie_exceptions WHERE profile_id = ?',
      [this.profileId],
    );
    this.hosts.clear();
    for (const row of rows) {
      this.hosts.add(textOf(row, 'host'));
    }
  }

  /** Lets other sites' cookies through on a site, or blocks them there again. */
  public async set(host: string, isAllowed: boolean): Promise<void> {
    const key: string = host.toLowerCase();
    if (isAllowed) {
      this.hosts.add(key);
    } else {
      this.hosts.delete(key);
    }
    await this.database.transaction([
      isAllowed
        ? {
            sql: 'INSERT INTO browser_cookie_exceptions (profile_id, host) VALUES (?, ?) ON CONFLICT (profile_id, host) DO NOTHING',
            parameters: [this.profileId, key],
          }
        : {
            sql: 'DELETE FROM browser_cookie_exceptions WHERE profile_id = ? AND host = ?',
            parameters: [this.profileId, key],
          },
    ]);
  }
}
