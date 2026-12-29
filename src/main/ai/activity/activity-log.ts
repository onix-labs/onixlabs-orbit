import type { OrbitPartName } from '@shared/actions/orbit-part-name';
import { ActivityDecision } from '@shared/ai/activity-decision';
import type { ActivityEntry } from '@shared/ai/activity-entry';
import { ActivityOutcome } from '@shared/ai/activity-outcome';
import type { ActivityQuery } from '@shared/ai/activity-query';
import type { ConversationId } from '@shared/ai/conversation-id';
import { conversationIdSchema } from '@shared/ai/conversation-id-schema';
import { orbitPartNameSchema } from '@shared/ai/orbit-part-name-schema';
import { redactSecrets } from '@shared/redaction/redact-secrets';
import * as z from 'zod';
import type { ZodType } from 'zod';

import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';
import { countSchema } from '../storage/count-schema';
import type { Clock } from '../time/clock';
import type { ActivityRecord } from './activity-record';
import { summariseInput } from './summarise-input';

interface ActivityRow {
  readonly id: number;
  readonly at: string;
  readonly agent: OrbitPartName;
  readonly conversationId: ConversationId | null;
  readonly actionName: string;
  readonly inputSummary: string;
  readonly decision: ActivityDecision;
  readonly outcome: ActivityOutcome;
  readonly detail: string;
}

const rowSchema: ZodType<ActivityRow> = z.object({
  id: countSchema,
  at: z.string(),
  agent: orbitPartNameSchema,
  conversationId: z.union([conversationIdSchema, z.null()]),
  actionName: z.string(),
  inputSummary: z.string(),
  decision: z.enum(ActivityDecision),
  outcome: z.enum(ActivityOutcome),
  detail: z.string(),
});

const columns: string =
  'id, at, agent, conversation_id AS conversationId, action_name AS actionName, input_summary AS inputSummary, decision, outcome, detail';

function toEntry(row: SqliteRow): ActivityEntry {
  const parsed: ActivityRow = rowSchema.parse(row);
  return {
    id: parsed.id,
    at: parsed.at,
    agent: parsed.agent,
    conversationId: parsed.conversationId ?? undefined,
    actionName: parsed.actionName,
    inputSummary: parsed.inputSummary,
    decision: parsed.decision,
    outcome: parsed.outcome,
    detail: parsed.detail,
  };
}

/**
 * Every action an agent ran or asked to run, appended and never edited: who asked, what, with what
 * (summarised, secrets hidden), what was decided and what came of it.
 */
export class ActivityLog {
  public constructor(
    private readonly database: Database,
    private readonly clock: Clock,
  ) {}

  public async append(record: ActivityRecord): Promise<void> {
    await this.database.transaction([
      {
        sql: `INSERT INTO ai_activity (at, agent, conversation_id, action_name, input_summary, decision, outcome, detail)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        parameters: [
          this.clock.now().toISOString(),
          record.agent,
          record.conversationId ?? null,
          record.actionName,
          summariseInput(record.input),
          record.decision,
          record.outcome,
          redactSecrets(record.detail).slice(0, 500),
        ],
      },
    ]);
  }

  public async list(query: ActivityQuery): Promise<ReadonlyArray<ActivityEntry>> {
    const text: string = query.text.trim();
    const pattern: string = `%${text.replace(/[\\%_]/g, '\\$&')}%`;
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT ${columns} FROM ai_activity
       WHERE (? IS NULL OR agent = ?)
         AND (? IS NULL OR decision = ?)
         AND (? = '' OR action_name LIKE ? ESCAPE '\\' OR input_summary LIKE ? ESCAPE '\\')
       ORDER BY id DESC LIMIT ?`,
      [
        query.agent ?? null,
        query.agent ?? null,
        query.decision ?? null,
        query.decision ?? null,
        text,
        pattern,
        pattern,
        query.limit,
      ],
    );
    return rows.map(toEntry);
  }

  public async all(): Promise<ReadonlyArray<ActivityEntry>> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT ${columns} FROM ai_activity ORDER BY id`,
      [],
    );
    return rows.map(toEntry);
  }
}
