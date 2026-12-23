import type { AppLogger } from '../../logging/app-logger';
import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';
import { numberOf } from '../storage/number-of';
import { textOf } from '../storage/text-of';
import { ZoomLevels } from '../zoom-levels';

/**
 * Each site's zoom, in SQLite, and in memory for reading while a page navigates.
 */
export class StoredZoomLevels extends ZoomLevels {
  private readonly factors: Map<string, number> = new Map<string, number>();

  public constructor(
    private readonly database: Database,
    private readonly profileId: string,
    private readonly logger: AppLogger,
  ) {
    super();
  }

  public async load(): Promise<void> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT host, factor FROM site_zoom WHERE profile_id = ?',
      [this.profileId],
    );
    this.factors.clear();
    for (const row of rows) {
      this.factors.set(textOf(row, 'host'), numberOf(row, 'factor'));
    }
  }

  public factorFor(host: string): number | undefined {
    return this.factors.get(host);
  }

  public set(host: string, factor: number): void {
    if (factor === 1) {
      this.factors.delete(host);
    } else {
      this.factors.set(host, factor);
    }
    void this.write(host, factor);
  }

  public async clear(): Promise<void> {
    this.factors.clear();
    await this.database.transaction([
      { sql: 'DELETE FROM site_zoom WHERE profile_id = ?', parameters: [this.profileId] },
    ]);
  }

  private async write(host: string, factor: number): Promise<void> {
    try {
      await this.database.transaction([
        factor === 1
          ? { sql: 'DELETE FROM site_zoom WHERE profile_id = ? AND host = ?', parameters: [this.profileId, host] }
          : {
              sql: 'INSERT INTO site_zoom (profile_id, host, factor) VALUES (?, ?, ?) ON CONFLICT (profile_id, host) DO UPDATE SET factor = excluded.factor',
              parameters: [this.profileId, host, factor],
            },
      ]);
    } catch (error: unknown) {
      this.logger.warn('browser', `Could not remember the zoom for ${host}.`, error);
    }
  }
}
