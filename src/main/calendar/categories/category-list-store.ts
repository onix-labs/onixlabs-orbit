import type { AccountId } from '@shared/accounts/account-id';
import * as z from 'zod';
import type { ZodSafeParseResult, ZodType } from 'zod';

import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';
import { CategoryListOutcome } from './category-list-outcome';
import type { RemoteCategory } from './remote-category';
import type { StoredCategoryList } from './stored-category-list';

const categoriesSchema: ZodType<ReadonlyArray<RemoteCategory>> = z.array(
  z.object({ name: z.string().max(255), preset: z.string().max(40) }),
);

/**
 * Each account's category list (Outlook's master categories), kept so category colours show at
 * once and offline; the sync asks for it again now and then.
 */
export class CategoryListStore {
  public constructor(private readonly database: Database) {}

  /**
   * @param accountId The account.
   * @returns Returns its list, or `undefined` when none was kept.
   */
  public async get(accountId: AccountId): Promise<StoredCategoryList | undefined> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT outcome, categories, fetched_at FROM calendar_category_lists WHERE account_id = ?',
      [accountId],
    );
    const row: SqliteRow | undefined = rows[0];
    return row === undefined ? undefined : this.read(row);
  }

  /** Every account's list, by account. */
  public async all(): Promise<ReadonlyMap<string, StoredCategoryList>> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT account_id, outcome, categories, fetched_at FROM calendar_category_lists',
      [],
    );
    const lists: Map<string, StoredCategoryList> = new Map<string, StoredCategoryList>();
    for (const row of rows) {
      const list: StoredCategoryList | undefined = this.read(row);
      if (list !== undefined) {
        lists.set(String(row['account_id']), list);
      }
    }
    return lists;
  }

  public async save(accountId: AccountId, list: StoredCategoryList): Promise<void> {
    await this.database.transaction([
      {
        sql: `INSERT INTO calendar_category_lists (account_id, outcome, categories, fetched_at) VALUES (?, ?, ?, ?)
              ON CONFLICT (account_id) DO UPDATE SET outcome = excluded.outcome, categories = excluded.categories,
                fetched_at = excluded.fetched_at`,
        parameters: [accountId, list.outcome, JSON.stringify(list.categories), list.fetchedAt],
      },
    ]);
  }

  public async delete(accountId: AccountId): Promise<void> {
    await this.database.transaction([
      { sql: 'DELETE FROM calendar_category_lists WHERE account_id = ?', parameters: [accountId] },
    ]);
  }

  private read(row: SqliteRow): StoredCategoryList | undefined {
    const outcome: CategoryListOutcome | undefined = Object.values(CategoryListOutcome).find(
      (each: CategoryListOutcome): boolean => each === row['outcome'],
    );
    if (outcome === undefined) {
      return undefined;
    }
    try {
      const parsed: ZodSafeParseResult<ReadonlyArray<RemoteCategory>> = categoriesSchema.safeParse(
        JSON.parse(String(row['categories'])),
      );
      return parsed.success ? { outcome, categories: parsed.data, fetchedAt: Number(row['fetched_at']) } : undefined;
    } catch {
      return undefined;
    }
  }
}
