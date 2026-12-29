import { ActionPolicy } from '@shared/ai/action-policy';
import * as z from 'zod';
import type { ZodType } from 'zod';

import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';

interface PolicyRow {
  readonly name: string;
  readonly policy: ActionPolicy;
}

const rowSchema: ZodType<PolicyRow> = z.object({ name: z.string(), policy: z.enum(ActionPolicy) });

/**
 * The user's rules, one per action name. Actions with no row use their default.
 */
export class ActionPolicyStore {
  public constructor(private readonly database: Database) {}

  public async load(): Promise<ReadonlyMap<string, ActionPolicy>> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query('SELECT name, policy FROM ai_action_policies', []);
    return new Map<string, ActionPolicy>(
      rows.map((row: SqliteRow): [string, ActionPolicy] => {
        const parsed: PolicyRow = rowSchema.parse(row);
        return [parsed.name, parsed.policy];
      }),
    );
  }

  public async save(name: string, policy: ActionPolicy | undefined): Promise<void> {
    await this.database.transaction([
      policy === undefined
        ? { sql: 'DELETE FROM ai_action_policies WHERE name = ?', parameters: [name] }
        : {
            sql: 'INSERT INTO ai_action_policies (name, policy) VALUES (?, ?) ON CONFLICT (name) DO UPDATE SET policy = excluded.policy',
            parameters: [name, policy],
          },
    ]);
  }
}
