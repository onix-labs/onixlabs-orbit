import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';
import { numberOf } from '../storage/number-of';
import { textOf } from '../storage/text-of';
import type { HstsEntry } from './hsts-entry';
import { HstsHosts } from './hsts-hosts';

/**
 * {@link HstsHosts} kept in SQLite (migration 110), so a site that asked for secure connections only
 * is still known after a restart. Only ordinary windows' visits are kept.
 */
export class HstsHostStore extends HstsHosts {
  public constructor(
    private readonly database: Database,
    private readonly profileId: string,
    now: () => number = Date.now,
  ) {
    super(now);
  }

  public async load(): Promise<void> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT host, include_subdomains, expires_at FROM browser_hsts_hosts WHERE profile_id = ? AND expires_at > ?',
      [this.profileId, this.now()],
    );
    this.entries.clear();
    for (const row of rows) {
      const host: string = textOf(row, 'host');
      this.entries.set(host, {
        host,
        includeSubdomains: numberOf(row, 'include_subdomains') === 1,
        expiresAt: numberOf(row, 'expires_at'),
      });
    }
  }

  /**
   * Notes a site's header and keeps it.
   * @param host The site.
   * @param header The header's value.
   */
  public async record(host: string, header: string): Promise<void> {
    const entry: HstsEntry | undefined = this.seen(host, header);
    await this.database.transaction([
      entry === undefined
        ? {
            sql: 'DELETE FROM browser_hsts_hosts WHERE profile_id = ? AND host = ?',
            parameters: [this.profileId, host.toLowerCase()],
          }
        : {
            sql: 'INSERT INTO browser_hsts_hosts (profile_id, host, include_subdomains, expires_at) VALUES (?, ?, ?, ?) ON CONFLICT (profile_id, host) DO UPDATE SET include_subdomains = excluded.include_subdomains, expires_at = excluded.expires_at',
            parameters: [this.profileId, entry.host, entry.includeSubdomains ? 1 : 0, entry.expiresAt],
          },
    ]);
  }

  public override async clear(): Promise<void> {
    await super.clear();
    await this.database.transaction([
      { sql: 'DELETE FROM browser_hsts_hosts WHERE profile_id = ?', parameters: [this.profileId] },
    ]);
  }
}
