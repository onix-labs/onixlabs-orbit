import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';
import { textOf } from '../storage/text-of';
import { MemoryAppLinkAnswers } from './memory-app-link-answers';

/**
 * The "always open" answers of ordinary windows, in SQLite (migration 109), with each also kept in
 * memory so a link is answered without waiting.
 */
export class AppLinkAnswerStore extends MemoryAppLinkAnswers {
  public constructor(
    private readonly database: Database,
    private readonly profileId: string,
  ) {
    super();
  }

  public async load(): Promise<void> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT origin, scheme FROM browser_app_link_answers WHERE profile_id = ?',
      [this.profileId],
    );
    this.allowed.clear();
    for (const row of rows) {
      this.allowed.add(this.keyOf(textOf(row, 'origin'), textOf(row, 'scheme')));
    }
  }

  public override async allow(origin: string, scheme: string): Promise<void> {
    await super.allow(origin, scheme);
    await this.database.transaction([
      {
        sql: 'INSERT INTO browser_app_link_answers (profile_id, origin, scheme) VALUES (?, ?, ?) ON CONFLICT (profile_id, origin, scheme) DO NOTHING',
        parameters: [this.profileId, origin, scheme.toLowerCase()],
      },
    ]);
  }

  public override async clear(): Promise<void> {
    await super.clear();
    await this.database.transaction([
      { sql: 'DELETE FROM browser_app_link_answers WHERE profile_id = ?', parameters: [this.profileId] },
    ]);
  }
}
