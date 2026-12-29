import type { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { AiConnectionId } from '@shared/ai/ai-connection-id';
import { aiConnectionIdSchema } from '@shared/ai/ai-connection-id-schema';
import { orbitPartNameSchema } from '@shared/ai/orbit-part-name-schema';
import * as z from 'zod';
import type { ZodType } from 'zod';

import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';
import { flagSchema } from '../storage/flag-schema';
import type { AgentSettings } from './agent-settings';

interface AgentRow {
  readonly part: OrbitPartName;
  readonly enabled: boolean;
  readonly connectionId: AiConnectionId | null;
  readonly model: string | null;
  readonly backgroundModel: string | null;
}

const rowSchema: ZodType<AgentRow> = z.object({
  part: orbitPartNameSchema,
  enabled: flagSchema,
  connectionId: z.union([aiConnectionIdSchema, z.null()]),
  model: z.union([z.string(), z.null()]),
  backgroundModel: z.union([z.string(), z.null()]),
});

/**
 * Each agent's settings. An agent with no row is switched off and has no connection.
 */
export class AgentSettingsStore {
  public constructor(private readonly database: Database) {}

  public async get(part: OrbitPartName): Promise<AgentSettings> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT part, enabled, connection_id AS connectionId, model, background_model AS backgroundModel FROM ai_agents WHERE part = ?',
      [part],
    );
    const row: SqliteRow | undefined = rows[0];
    if (row === undefined) {
      return { part, enabled: false, connectionId: undefined, model: undefined, backgroundModel: undefined };
    }
    const parsed: AgentRow = rowSchema.parse(row);
    return {
      part: parsed.part,
      enabled: parsed.enabled,
      connectionId: parsed.connectionId ?? undefined,
      model: parsed.model ?? undefined,
      backgroundModel: parsed.backgroundModel ?? undefined,
    };
  }

  public async save(settings: AgentSettings): Promise<void> {
    await this.database.transaction([
      {
        sql: `INSERT INTO ai_agents (part, enabled, connection_id, model, background_model) VALUES (?, ?, ?, ?, ?)
              ON CONFLICT (part) DO UPDATE SET enabled = excluded.enabled, connection_id = excluded.connection_id,
                model = excluded.model, background_model = excluded.background_model`,
        parameters: [
          settings.part,
          settings.enabled ? 1 : 0,
          settings.connectionId ?? null,
          settings.model ?? null,
          settings.backgroundModel ?? null,
        ],
      },
    ]);
  }
}
