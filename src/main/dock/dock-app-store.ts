import type { DockAppId } from '@shared/dock/dock-app-id';
import type { ZodSafeParseResult } from 'zod';

import type { Database } from '../storage/database';
import type { SqliteRow } from '../storage/sqlite-row';
import type { SqliteStatement } from '../storage/sqlite-statement';
import type { DockAppRecord } from './dock-app-record';
import type { DockAppRow } from './dock-app-row';
import { dockAppRowSchema } from './dock-app-row-schema';

/**
 * The docked apps, kept in the `dock_apps` table in dock order.
 */
export class DockAppStore {
  public constructor(private readonly database: Database) {}

  /** Every docked app, in dock order. Rows that no longer pass their checks are skipped. */
  public async list(): Promise<ReadonlyArray<DockAppRecord>> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT id, name, home_url AS homeUrl, icon_url AS iconUrl, has_chosen_icon AS hasChosenIcon, partition, ' +
        'is_muted AS isMuted, user_agent AS userAgent, zoom_factor AS zoomFactor FROM dock_apps ORDER BY position, rowid',
      [],
    );
    return rows.flatMap((row: SqliteRow): Array<DockAppRecord> => {
      const parsed: ZodSafeParseResult<DockAppRow> = dockAppRowSchema.safeParse(row);
      return parsed.success ? [this.toRecord(parsed.data)] : [];
    });
  }

  /**
   * Adds an app, or saves the changes to one, keeping its place in the dock.
   * @param record The app.
   * @param position Its place in the dock, for a new app.
   */
  public async save(record: DockAppRecord, position: number): Promise<void> {
    await this.database.transaction([
      {
        sql:
          'INSERT INTO dock_apps (id, name, home_url, icon_url, has_chosen_icon, partition, is_muted, position, user_agent, zoom_factor) ' +
          'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO UPDATE SET name = excluded.name, ' +
          'home_url = excluded.home_url, icon_url = excluded.icon_url, has_chosen_icon = excluded.has_chosen_icon, ' +
          'is_muted = excluded.is_muted, user_agent = excluded.user_agent, zoom_factor = excluded.zoom_factor',
        parameters: [
          record.id,
          record.name,
          record.homeUrl,
          record.iconUrl ?? null,
          record.hasChosenIcon ? 1 : 0,
          record.partition,
          record.isMuted ? 1 : 0,
          position,
          record.userAgent,
          record.zoomFactor,
        ],
      },
    ]);
  }

  public async remove(id: DockAppId): Promise<void> {
    await this.database.transaction([{ sql: 'DELETE FROM dock_apps WHERE id = ?', parameters: [id] }]);
  }

  /**
   * Saves the dock's order.
   * @param ids Every app's id, in dock order.
   */
  public async saveOrder(ids: ReadonlyArray<DockAppId>): Promise<void> {
    await this.database.transaction(
      ids.map((id: DockAppId, position: number): SqliteStatement => ({
        sql: 'UPDATE dock_apps SET position = ? WHERE id = ?',
        parameters: [position, id],
      })),
    );
  }

  private toRecord(row: DockAppRow): DockAppRecord {
    return {
      id: row.id,
      name: row.name,
      homeUrl: row.homeUrl,
      iconUrl: row.iconUrl ?? undefined,
      hasChosenIcon: row.hasChosenIcon !== 0,
      partition: row.partition,
      isMuted: row.isMuted !== 0,
      userAgent: row.userAgent,
      zoomFactor: row.zoomFactor,
    };
  }
}
