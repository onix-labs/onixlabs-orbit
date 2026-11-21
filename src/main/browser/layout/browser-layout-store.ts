import type { BrowserLayout } from '@shared/browser/browser-layout';
import { browserLayoutSchema } from '@shared/browser/browser-layout-schema';
import { defaultBrowserLayout } from '@shared/browser/default-browser-layout';

import type { AppLogger } from '../../logging/app-logger';
import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';
import { textOf } from '../storage/text-of';

/**
 * How the browser's side panel is laid out, as one checked JSON row in the browser's own table.
 * Every window opens with it. An unreadable layout falls back to the default.
 */
export class BrowserLayoutStore {
  private current: BrowserLayout = defaultBrowserLayout;

  public constructor(
    private readonly database: Database,
    private readonly logger: AppLogger,
  ) {}

  public get layout(): BrowserLayout {
    return this.current;
  }

  public async load(): Promise<void> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT state FROM browser_layout WHERE id = 1',
      [],
    );
    const [row] = rows;
    if (row === undefined) {
      return;
    }
    try {
      this.current = browserLayoutSchema.parse(JSON.parse(textOf(row, 'state')));
    } catch (error: unknown) {
      this.logger.warn('browser', 'The side panel’s layout could not be read; using the default.', error);
    }
  }

  /**
   * Keeps a new layout, checked again here.
   * @param layout The layout.
   * @returns Returns the layout kept.
   */
  public async update(layout: BrowserLayout): Promise<BrowserLayout> {
    const checked: BrowserLayout = browserLayoutSchema.parse(layout);
    await this.database.transaction([
      {
        sql: 'INSERT INTO browser_layout (id, state) VALUES (1, ?) ON CONFLICT (id) DO UPDATE SET state = excluded.state',
        parameters: [JSON.stringify(checked)],
      },
    ]);
    this.current = checked;
    return checked;
  }
}
