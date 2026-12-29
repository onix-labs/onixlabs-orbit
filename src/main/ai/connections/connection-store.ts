import type { AiConnectionId } from '@shared/ai/ai-connection-id';
import { aiConnectionIdSchema } from '@shared/ai/ai-connection-id-schema';
import { AiPreset } from '@shared/ai/ai-preset';
import { AiProviderKind } from '@shared/ai/ai-provider-kind';
import * as z from 'zod';
import type { ZodType } from 'zod';

import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';
import type { ModelInfo } from '../providers/model-info';
import type { StoredConnection } from './stored-connection';

interface ConnectionRow {
  readonly id: AiConnectionId;
  readonly preset: AiPreset;
  readonly kind: AiProviderKind;
  readonly label: string;
  readonly baseUrl: string;
  readonly models: string;
  readonly defaultModel: string;
  readonly modelLimits: string;
}

const columns: string =
  'id, preset, kind, label, base_url AS baseUrl, models, default_model AS defaultModel, model_limits AS modelLimits';
const limitSchema: ZodType<number | undefined> = z.union([z.number().int().positive(), z.undefined()]);
const modelLimitsSchema: ZodType<ReadonlyArray<ModelInfo>> = z.array(
  z.object({ id: z.string(), contextWindow: limitSchema, maxOutputTokens: limitSchema }),
);

// Limits are only a better guess than the built-in ones, so an unreadable list is no list.
function readLimits(json: string): ReadonlyArray<ModelInfo> {
  try {
    const parsed: z.ZodSafeParseResult<ReadonlyArray<ModelInfo>> = modelLimitsSchema.safeParse(JSON.parse(json));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

const rowSchema: ZodType<StoredConnection> = z
  .object({
    id: aiConnectionIdSchema,
    preset: z.enum(AiPreset),
    kind: z.enum(AiProviderKind),
    label: z.string(),
    baseUrl: z.string(),
    models: z.string(),
    defaultModel: z.string(),
    modelLimits: z.string(),
  })
  .transform((row: ConnectionRow): StoredConnection => ({
    id: row.id,
    preset: row.preset,
    kind: row.kind,
    label: row.label,
    baseUrl: row.baseUrl,
    models: z.array(z.string()).parse(JSON.parse(row.models)),
    defaultModel: row.defaultModel,
    modelLimits: readLimits(row.modelLimits),
  }));

/**
 * The AI connections table. Keys are not here.
 */
export class ConnectionStore {
  public constructor(private readonly database: Database) {}

  public async list(): Promise<ReadonlyArray<StoredConnection>> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT ${columns} FROM ai_connections ORDER BY created_at, id`,
      [],
    );
    return rows.map((row: SqliteRow): StoredConnection => rowSchema.parse(row));
  }

  public async get(id: AiConnectionId): Promise<StoredConnection | undefined> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT ${columns} FROM ai_connections WHERE id = ?`,
      [id],
    );
    const row: SqliteRow | undefined = rows[0];
    return row === undefined ? undefined : rowSchema.parse(row);
  }

  public async save(connection: StoredConnection, createdAt: string): Promise<void> {
    await this.database.transaction([
      {
        sql: `INSERT INTO ai_connections
                (id, preset, kind, label, base_url, models, default_model, model_limits, created_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
              ON CONFLICT (id) DO UPDATE SET label = excluded.label, base_url = excluded.base_url,
                models = excluded.models, default_model = excluded.default_model,
                model_limits = excluded.model_limits`,
        parameters: [
          connection.id,
          connection.preset,
          connection.kind,
          connection.label,
          connection.baseUrl,
          JSON.stringify(connection.models),
          connection.defaultModel,
          JSON.stringify(connection.modelLimits),
          createdAt,
        ],
      },
    ]);
  }

  public async remove(id: AiConnectionId): Promise<void> {
    await this.database.transaction([{ sql: 'DELETE FROM ai_connections WHERE id = ?', parameters: [id] }]);
  }
}
