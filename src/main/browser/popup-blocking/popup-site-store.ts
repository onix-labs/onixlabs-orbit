import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';
import { textOf } from '../storage/text-of';
import { MemoryPopupSites } from './memory-popup-sites';

/**
 * The sites ordinary windows let open pop-ups without a click, in SQLite (migration 113) and in
 * memory, so each pop-up is answered without waiting.
 */
export class PopupSiteStore extends MemoryPopupSites {
  public constructor(
    private readonly database: Database,
    private readonly profileId: string,
  ) {
    super();
  }

  public async load(): Promise<void> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT host FROM browser_popup_sites WHERE profile_id = ?',
      [this.profileId],
    );
    this.hosts.clear();
    for (const row of rows) {
      this.hosts.add(textOf(row, 'host'));
    }
  }

  public override async allow(host: string): Promise<void> {
    await super.allow(host);
    await this.database.transaction([
      {
        sql: 'INSERT INTO browser_popup_sites (profile_id, host) VALUES (?, ?) ON CONFLICT (profile_id, host) DO NOTHING',
        parameters: [this.profileId, host.toLowerCase()],
      },
    ]);
  }

  public override async clear(): Promise<void> {
    await super.clear();
    await this.database.transaction([
      { sql: 'DELETE FROM browser_popup_sites WHERE profile_id = ?', parameters: [this.profileId] },
    ]);
  }
}
