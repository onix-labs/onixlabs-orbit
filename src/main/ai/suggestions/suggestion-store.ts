import type { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { ConversationId } from '@shared/ai/conversation-id';
import { conversationIdSchema } from '@shared/ai/conversation-id-schema';
import { orbitPartNameSchema } from '@shared/ai/orbit-part-name-schema';
import type { Suggestion } from '@shared/ai/suggestion';
import type { SuggestionId } from '@shared/ai/suggestion-id';
import { suggestionIdSchema } from '@shared/ai/suggestion-id-schema';
import { SuggestionStatus } from '@shared/ai/suggestion-status';
import * as z from 'zod';
import type { ZodType } from 'zod';

import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';
import type { IdSource } from '../ids/id-source';
import type { Clock } from '../time/clock';
import type { SuggestionDraft } from './suggestion-draft';

interface SuggestionRow {
  readonly id: SuggestionId;
  readonly subjectKey: string;
  readonly agent: OrbitPartName;
  readonly title: string;
  readonly body: string;
  readonly actionName: string | null;
  readonly actionInput: string | null;
  readonly status: SuggestionStatus;
  readonly outcome: string;
  readonly conversationId: ConversationId | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

const rowSchema: ZodType<SuggestionRow> = z.object({
  id: suggestionIdSchema,
  subjectKey: z.string(),
  agent: orbitPartNameSchema,
  title: z.string(),
  body: z.string(),
  actionName: z.union([z.string(), z.null()]),
  actionInput: z.union([z.string(), z.null()]),
  status: z.enum(SuggestionStatus),
  outcome: z.string(),
  conversationId: z.union([conversationIdSchema, z.null()]),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const columns: string =
  'id, subject_key AS subjectKey, agent, title, body, action_name AS actionName, action_input AS actionInput, ' +
  'status, outcome, conversation_id AS conversationId, created_at AS createdAt, updated_at AS updatedAt';

function toSuggestion(row: SqliteRow): Suggestion {
  const parsed: SuggestionRow = rowSchema.parse(row);
  return {
    id: parsed.id,
    agent: parsed.agent,
    subjectKey: parsed.subjectKey,
    title: parsed.title,
    body: parsed.body,
    actionName: parsed.actionName ?? undefined,
    actionInput: parsed.actionInput ?? undefined,
    status: parsed.status,
    outcome: parsed.outcome,
    conversationId: parsed.conversationId ?? undefined,
    createdAt: parsed.createdAt,
    updatedAt: parsed.updatedAt,
  };
}

/**
 * The agents' suggestions, at most one per subject key, kept whatever happens to them. That one rule
 * gives both promises: the same invitation seen in mail and in the calendar asks once, and a
 * dismissed suggestion never comes back for the same thing.
 */
export class SuggestionStore {
  public constructor(
    private readonly database: Database,
    private readonly ids: IdSource,
    private readonly clock: Clock,
  ) {}

  /**
   * Adds a suggestion unless one already exists for its subject.
   * @param draft The suggestion.
   * @returns Returns the new suggestion, or `undefined` when its subject already had one.
   */
  public async propose(draft: SuggestionDraft): Promise<Suggestion | undefined> {
    const id: SuggestionId = this.ids.suggestion();
    const now: string = this.clock.now().toISOString();
    await this.database.transaction([
      {
        sql: `INSERT INTO ai_suggestions (id, subject_key, agent, title, body, action_name, action_input, status,
                outcome, conversation_id, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, '', ?, ?, ?)
              ON CONFLICT (subject_key) DO NOTHING`,
        parameters: [
          id,
          draft.subjectKey,
          draft.agent,
          draft.title,
          draft.body,
          draft.actionName ?? null,
          draft.actionInput === undefined ? null : JSON.stringify(draft.actionInput, undefined, 2),
          SuggestionStatus.Open,
          draft.conversationId ?? null,
          now,
          now,
        ],
      },
    ]);
    return this.get(id);
  }

  public async hasSubject(subjectKey: string): Promise<boolean> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT 1 FROM ai_suggestions WHERE subject_key = ?',
      [subjectKey],
    );
    return rows.length > 0;
  }

  public async get(id: SuggestionId): Promise<Suggestion | undefined> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT ${columns} FROM ai_suggestions WHERE id = ?`,
      [id],
    );
    const row: SqliteRow | undefined = rows[0];
    return row === undefined ? undefined : toSuggestion(row);
  }

  public async list(includeClosed: boolean): Promise<ReadonlyArray<Suggestion>> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT ${columns} FROM ai_suggestions WHERE ? = 1 OR status IN ('open', 'running')
       ORDER BY created_at DESC LIMIT 500`,
      [includeClosed ? 1 : 0],
    );
    return rows.map(toSuggestion);
  }

  public async update(id: SuggestionId, status: SuggestionStatus, outcome: string): Promise<Suggestion | undefined> {
    await this.database.transaction([
      {
        sql: 'UPDATE ai_suggestions SET status = ?, outcome = ?, updated_at = ? WHERE id = ?',
        parameters: [status, outcome, this.clock.now().toISOString(), id],
      },
    ]);
    return this.get(id);
  }
}
