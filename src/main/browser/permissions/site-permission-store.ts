import { PermissionDecision } from '@shared/browser/permission-decision';
import { SitePermission } from '@shared/browser/site-permission';
import type { SitePermissionEntry } from '@shared/browser/site-permission-entry';

import { enumMemberOf } from '@shared/models/enum-member-of';

import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';
import { textOf } from '../storage/text-of';
import { MemorySitePermissionAnswers } from './memory-site-permission-answers';

/**
 * The remembered answers of ordinary windows, in SQLite, with every answer also kept in memory for
 * Chromium's synchronous checks.
 */
export class SitePermissionStore extends MemorySitePermissionAnswers {
  public constructor(
    private readonly database: Database,
    private readonly profileId: string,
  ) {
    super();
  }

  public async load(): Promise<void> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT origin, permission, decision FROM site_permissions WHERE profile_id = ?',
      [this.profileId],
    );
    this.entries.clear();
    for (const row of rows) {
      const permission: SitePermission | undefined = enumMemberOf(
        Object.values(SitePermission),
        textOf(row, 'permission'),
      );
      const decision: PermissionDecision =
        enumMemberOf(Object.values(PermissionDecision), textOf(row, 'decision')) ?? PermissionDecision.Block;
      if (permission !== undefined) {
        const origin: string = textOf(row, 'origin');
        this.entries.set(this.keyOf(origin, permission), { origin, permission, decision });
      }
    }
  }

  public override async remember(entry: SitePermissionEntry): Promise<void> {
    await super.remember(entry);
    await this.database.transaction([
      {
        sql: 'INSERT INTO site_permissions (profile_id, origin, permission, decision) VALUES (?, ?, ?, ?) ON CONFLICT (profile_id, origin, permission) DO UPDATE SET decision = excluded.decision',
        parameters: [this.profileId, entry.origin, entry.permission, entry.decision],
      },
    ]);
  }

  public override async forget(origin: string, permission: SitePermission): Promise<void> {
    await super.forget(origin, permission);
    await this.database.transaction([
      {
        sql: 'DELETE FROM site_permissions WHERE profile_id = ? AND origin = ? AND permission = ?',
        parameters: [this.profileId, origin, permission],
      },
    ]);
  }

  public override async clear(): Promise<void> {
    await super.clear();
    await this.database.transaction([
      { sql: 'DELETE FROM site_permissions WHERE profile_id = ?', parameters: [this.profileId] },
    ]);
  }
}
