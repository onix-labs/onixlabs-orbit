import type { OrbitPartName } from '@shared/actions/orbit-part-name';
import { AiPreset } from '@shared/ai/ai-preset';
import { orbitPartNameSchema } from '@shared/ai/orbit-part-name-schema';
import type { UsageRow } from '@shared/ai/usage-row';
import { z, type ZodType } from 'zod';

import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';
import { countSchema } from '../storage/count-schema';
import { flagSchema } from '../storage/flag-schema';
import type { Clock } from '../time/clock';
import { estimateCost } from './estimate-cost';
import type { UsageRecord } from './usage-record';

interface UsageTableRow {
  readonly day: string;
  readonly provider: AiPreset;
  readonly model: string;
  readonly agent: OrbitPartName;
  readonly inputTokens: number;
  readonly outputTokens: number;
  readonly cost: number | null;
  readonly costIsEstimate: boolean;
}

const rowSchema: ZodType<UsageTableRow> = z.object({
  day: z.string(),
  provider: z.enum(AiPreset),
  model: z.string(),
  agent: orbitPartNameSchema,
  inputTokens: countSchema,
  outputTokens: countSchema,
  cost: z.union([z.number(), z.null()]),
  costIsEstimate: flagSchema,
});

/**
 * Tokens in and out, per day, provider, model and agent, with the cost where it is known: reported
 * by the provider when it says, estimated from the price table otherwise, and nothing at all for
 * Ollama, which runs on the user's own computer.
 */
export class UsageStore {
  public constructor(
    private readonly database: Database,
    private readonly clock: Clock,
  ) {}

  public async record(record: UsageRecord): Promise<void> {
    const reported: number | undefined = record.usage.cost;
    const estimated: number | undefined =
      reported !== undefined || record.provider === AiPreset.Ollama
        ? undefined
        : estimateCost(record.model, record.usage.inputTokens, record.usage.outputTokens);
    const cost: number | undefined = record.provider === AiPreset.Ollama ? 0 : (reported ?? estimated);
    await this.database.transaction([
      {
        sql: `INSERT INTO ai_usage (day, provider, model, agent, input_tokens, output_tokens, cost, cost_is_estimate)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?)
              ON CONFLICT (day, provider, model, agent) DO UPDATE SET
                input_tokens = input_tokens + excluded.input_tokens,
                output_tokens = output_tokens + excluded.output_tokens,
                cost = CASE WHEN excluded.cost IS NULL THEN cost ELSE COALESCE(cost, 0) + excluded.cost END,
                cost_is_estimate = MAX(cost_is_estimate, excluded.cost_is_estimate)`,
        parameters: [
          this.clock.now().toISOString().slice(0, 10),
          record.provider,
          record.model,
          record.agent,
          record.usage.inputTokens,
          record.usage.outputTokens,
          cost ?? null,
          estimated === undefined ? 0 : 1,
        ],
      },
    ]);
  }

  public async list(days: number): Promise<ReadonlyArray<UsageRow>> {
    const since: string = new Date(this.clock.now().getTime() - (days - 1) * 86_400_000).toISOString().slice(0, 10);
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT day, provider, model, agent, input_tokens AS inputTokens, output_tokens AS outputTokens, cost,
        cost_is_estimate AS costIsEstimate
       FROM ai_usage WHERE day >= ? ORDER BY day DESC, provider, model, agent`,
      [since],
    );
    return rows.map((row: SqliteRow): UsageRow => {
      const parsed: UsageTableRow = rowSchema.parse(row);
      return {
        day: parsed.day,
        provider: parsed.provider,
        model: parsed.model,
        agent: parsed.agent,
        inputTokens: parsed.inputTokens,
        outputTokens: parsed.outputTokens,
        cost: parsed.cost ?? undefined,
        costIsEstimate: parsed.costIsEstimate,
      };
    });
  }
}
