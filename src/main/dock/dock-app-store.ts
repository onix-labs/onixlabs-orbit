import type { DockAppId } from '@shared/dock/dock-app-id';
import { DockIconSource } from '@shared/dock/dock-icon-source';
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
      'SELECT id, name, home_url AS homeUrl, icon_url AS iconUrl, has_chosen_icon AS hasChosenIcon, ' +
        'icon_source AS iconSource, partition, ' +
        'is_muted AS isMuted, user_agent AS userAgent, zoom_factor AS zoomFactor, ' +
        'unread_source AS unreadSource FROM dock_apps ORDER BY position, rowid',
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
          'INSERT INTO dock_apps (id, name, home_url, icon_url, has_chosen_icon, icon_source, partition, is_muted, ' +
          'position, user_agent, zoom_factor, unread_source) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ' +
          'ON CONFLICT (id) DO UPDATE SET ' +
          'name = excluded.name, home_url = excluded.home_url, icon_url = excluded.icon_url, ' +
          'has_chosen_icon = excluded.has_chosen_icon, icon_source = excluded.icon_source, ' +
          'is_muted = excluded.is_muted, user_agent = excluded.user_agent, zoom_factor = excluded.zoom_factor, ' +
          'unread_source = excluded.unread_source',
        parameters: [
          record.id,
          record.name,
          record.homeUrl,
          record.iconUrl ?? null,
          // Kept in step for an older Orbit, which reads only this.
          record.iconSource === DockIconSource.Chosen ? 1 : 0,
          record.iconSource,
          record.partition,
          record.isMuted ? 1 : 0,
          position,
          record.userAgent,
          record.zoomFactor,
          record.unreadSource,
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
      iconSource: this.toIconSource(row),
      partition: row.partition,
      isMuted: row.isMuted !== 0,
      userAgent: row.userAgent,
      zoomFactor: row.zoomFactor,
      unreadSource: row.unreadSource,
    };
  }

  // `has_chosen_icon` decides whether the picture is the user's, as an older Orbit, run in between,
  // keeps only that; `icon_source` tells the site's two icons apart.
  private toIconSource(row: DockAppRow): DockIconSource {
    if (row.hasChosenIcon !== 0) {
      return DockIconSource.Chosen;
    }
    return row.iconSource === DockIconSource.Favicon ? DockIconSource.Favicon : DockIconSource.AppIcon;
  }
}
