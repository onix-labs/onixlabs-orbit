import type { SiteIcon } from '@shared/browser/site-icon';
import { siteIconSchema } from '@shared/browser/site-icon-schema';

import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';
import { textOf } from '../storage/text-of';
import type { KeptSiteIcon } from './kept-site-icon';

/**
 * The kept site icons, in the `site_icons` table, one per host.
 */
export class SiteIconStore {
  public constructor(
    private readonly database: Database,
    private readonly profileId: string,
  ) {}

  /** Every kept icon. Rows that no longer pass their checks are skipped. */
  public async list(): Promise<ReadonlyArray<KeptSiteIcon>> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT host, icon_url, source_url FROM site_icons WHERE profile_id = ?',
      [this.profileId],
    );
    return rows.flatMap((row: SqliteRow): Array<KeptSiteIcon> => {
      const icon: SiteIcon = { host: textOf(row, 'host'), iconUrl: textOf(row, 'icon_url') };
      return siteIconSchema.safeParse(icon).success ? [{ ...icon, sourceUrl: textOf(row, 'source_url') }] : [];
    });
  }

  public async save(icon: KeptSiteIcon, now: number): Promise<void> {
    await this.database.transaction([
      {
        sql:
          'INSERT INTO site_icons (profile_id, host, icon_url, source_url, updated_at) VALUES (?, ?, ?, ?, ?) ' +
          'ON CONFLICT (profile_id, host) DO UPDATE SET icon_url = excluded.icon_url, source_url = excluded.source_url, ' +
          'updated_at = excluded.updated_at',
        parameters: [this.profileId, icon.host, icon.iconUrl, icon.sourceUrl, now],
      },
    ]);
  }

  /** Forgets every icon, with the rest of the browsing data. */
  public async clear(): Promise<void> {
    await this.database.transaction([
      { sql: 'DELETE FROM site_icons WHERE profile_id = ?', parameters: [this.profileId] },
    ]);
  }
}
