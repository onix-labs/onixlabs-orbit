import type { AppLogger } from '../../logging/app-logger';
import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';
import { textOf } from '../storage/text-of';
import type { BrowserSessionState } from './browser-session-state';
import { readBrowserSession } from './read-browser-session';

/**
 * The session to restore after a restart, as one JSON row in SQLite. Each write replaces the row in
 * one transaction, so a crash mid-write leaves the previous session intact.
 */
export class SessionStore {
  public constructor(
    private readonly database: Database,
    private readonly logger: AppLogger,
  ) {}

  public async load(): Promise<BrowserSessionState | undefined> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT state FROM browser_session WHERE id = 1',
      [],
    );
    const [row] = rows;
    if (row === undefined) {
      return undefined;
    }
    try {
      return readBrowserSession(JSON.parse(textOf(row, 'state')));
    } catch (error: unknown) {
      this.logger.warn('browser', 'The saved session could not be read; starting afresh.', error);
      return undefined;
    }
  }

  public async save(state: BrowserSessionState): Promise<void> {
    await this.database.transaction([
      {
        sql: 'INSERT INTO browser_session (id, state) VALUES (1, ?) ON CONFLICT (id) DO UPDATE SET state = excluded.state',
        parameters: [JSON.stringify(state)],
      },
    ]);
  }
}
