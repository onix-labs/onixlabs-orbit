import type { BackgroundBudget } from '@shared/ai/background-budget';
import { backgroundBudgetSchema } from '@shared/ai/background-budget-schema';
import { defaultBackgroundBudget } from '@shared/ai/default-background-budget';
import * as z from 'zod';
import type { ZodSafeParseResult, ZodType } from 'zod';

import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';

const settingsKey: string = 'background-budget';
const storedSchema: ZodType<Readonly<Record<string, unknown>>> = z.record(z.string(), z.unknown());

/**
 * The background budget, kept in `ai_settings` as checked JSON. Anything unreadable reads as the
 * default, so a damaged row never lifts the limit.
 */
export class BackgroundBudgetStore {
  public constructor(private readonly database: Database) {}

  public async read(): Promise<BackgroundBudget> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query('SELECT value FROM ai_settings WHERE key = ?', [
      settingsKey,
    ]);
    const value: unknown = rows[0]?.['value'];
    if (typeof value !== 'string') {
      return defaultBackgroundBudget;
    }
    try {
      // JSON drops a limit that is not set; it is put back before the check.
      const stored: Readonly<Record<string, unknown>> = storedSchema.parse(JSON.parse(value));
      const parsed: ZodSafeParseResult<BackgroundBudget> = backgroundBudgetSchema.safeParse({
        daily: undefined,
        monthly: undefined,
        ...stored,
      });
      return parsed.success ? parsed.data : defaultBackgroundBudget;
    } catch {
      return defaultBackgroundBudget;
    }
  }

  public async save(budget: BackgroundBudget): Promise<void> {
    await this.database.transaction([
      {
        sql: 'INSERT INTO ai_settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value',
        parameters: [settingsKey, JSON.stringify(budget)],
      },
    ]);
  }
}
