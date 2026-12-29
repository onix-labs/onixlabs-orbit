import type { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { ChatMessage } from '@shared/ai/chat-message';
import { chatMessageSchema } from '@shared/ai/chat-message-schema';
import type { ConversationId } from '@shared/ai/conversation-id';
import { conversationIdSchema } from '@shared/ai/conversation-id-schema';
import { ConversationOrigin } from '@shared/ai/conversation-origin';
import { orbitPartNameSchema } from '@shared/ai/orbit-part-name-schema';
import * as z from 'zod';
import type { ZodType } from 'zod';

import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';
import { flagSchema } from '../storage/flag-schema';
import { nullableTextSchema } from '../storage/nullable-text-schema';
import type { Clock } from '../time/clock';
import type { PrivateConversation } from './private-conversation';
import type { StoredConversation } from './stored-conversation';

interface ConversationRow {
  readonly id: ConversationId;
  readonly agent: OrbitPartName;
  readonly title: string;
  readonly origin: ConversationOrigin;
  readonly hasUntrusted: boolean;
  readonly isShortened: boolean;
  readonly updatedAt: string;
  readonly model: string | undefined;
}

const rowSchema: ZodType<ConversationRow> = z.object({
  id: conversationIdSchema,
  agent: orbitPartNameSchema,
  title: z.string(),
  origin: z.enum(ConversationOrigin),
  hasUntrusted: flagSchema,
  isShortened: flagSchema,
  updatedAt: z.string(),
  model: nullableTextSchema,
});
const columns: string =
  'id, agent, title, origin, has_untrusted AS hasUntrusted, is_shortened AS isShortened, updated_at AS updatedAt, model';
const bodySchema: ZodType<Readonly<Record<string, unknown>>> = z.record(z.string(), z.unknown());

function toConversation(row: SqliteRow): StoredConversation {
  const parsed: ConversationRow = rowSchema.parse(row);
  return {
    id: parsed.id,
    agent: parsed.agent,
    title: parsed.title,
    origin: parsed.origin,
    hasUntrusted: parsed.hasUntrusted,
    isShortened: parsed.isShortened,
    updatedAt: parsed.updatedAt,
    model: parsed.model,
  };
}

/**
 * Conversations and their messages. Messages are only ever appended, so what the model read stays
 * exactly as it was: providers cache on it, and Anthropic's thinking blocks are only valid in the
 * conversation that produced them.
 *
 * A conversation started in a private window is kept in memory only: it is never written to the
 * database, it stays out of the list, and once discarded it is gone (a run still finishing writes
 * nowhere).
 */
export class ConversationStore {
  private readonly privateOnes: Map<ConversationId, PrivateConversation> = new Map<
    ConversationId,
    PrivateConversation
  >();
  private readonly discarded: Set<ConversationId> = new Set<ConversationId>();

  public constructor(
    private readonly database: Database,
    private readonly clock: Clock,
  ) {}

  public async create(conversation: StoredConversation): Promise<void> {
    const now: string = this.clock.now().toISOString();
    if (conversation.isPrivate === true) {
      this.privateOnes.set(conversation.id, {
        conversation: { ...conversation, updatedAt: now, isShortened: false },
        messages: [],
      });
      return;
    }
    await this.database.transaction([
      {
        sql: `INSERT INTO ai_conversations (id, agent, title, origin, has_untrusted, created_at, updated_at, model)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        parameters: [
          conversation.id,
          conversation.agent,
          conversation.title,
          conversation.origin,
          conversation.hasUntrusted ? 1 : 0,
          now,
          now,
          conversation.model ?? null,
        ],
      },
    ]);
  }

  public async get(id: ConversationId): Promise<StoredConversation | undefined> {
    if (this.isPrivate(id)) {
      return this.privateOnes.get(id)?.conversation;
    }
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT ${columns} FROM ai_conversations WHERE id = ?`,
      [id],
    );
    const row: SqliteRow | undefined = rows[0];
    return row === undefined ? undefined : toConversation(row);
  }

  public async list(agent: OrbitPartName | undefined): Promise<ReadonlyArray<StoredConversation>> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT ${columns} FROM ai_conversations WHERE (? IS NULL OR agent = ?) ORDER BY updated_at DESC LIMIT 200`,
      [agent ?? null, agent ?? null],
    );
    return rows.map(toConversation);
  }

  public async messages(id: ConversationId): Promise<ReadonlyArray<ChatMessage>> {
    if (this.isPrivate(id)) {
      return [...(this.privateOnes.get(id)?.messages ?? [])];
    }
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT body FROM ai_messages WHERE conversation_id = ? ORDER BY position',
      [id],
    );
    return rows.map((row: SqliteRow): ChatMessage => {
      const body: unknown = row['body'];
      // JSON drops keys whose value is undefined; they are put back before the check.
      const stored: Readonly<Record<string, unknown>> = bodySchema.parse(
        JSON.parse(typeof body === 'string' ? body : '{}'),
      );
      return chatMessageSchema.parse({ replay: undefined, ...stored });
    });
  }

  public async append(id: ConversationId, message: ChatMessage): Promise<void> {
    if (this.isPrivate(id)) {
      this.changePrivate(id, { updatedAt: this.clock.now().toISOString() }, message);
      return;
    }
    await this.database.transaction([
      {
        sql: `INSERT INTO ai_messages (conversation_id, position, body)
              SELECT ?, COALESCE(MAX(position) + 1, 0), ? FROM ai_messages WHERE conversation_id = ?`,
        parameters: [id, JSON.stringify(message), id],
      },
      {
        sql: 'UPDATE ai_conversations SET updated_at = ? WHERE id = ?',
        parameters: [this.clock.now().toISOString(), id],
      },
    ]);
  }

  public async markUntrusted(id: ConversationId): Promise<void> {
    if (this.isPrivate(id)) {
      this.changePrivate(id, { hasUntrusted: true });
      return;
    }
    await this.database.transaction([
      { sql: 'UPDATE ai_conversations SET has_untrusted = 1 WHERE id = ?', parameters: [id] },
    ]);
  }

  public async setModel(id: ConversationId, model: string): Promise<void> {
    if (this.isPrivate(id)) {
      this.changePrivate(id, { model });
      return;
    }
    await this.database.transaction([
      { sql: 'UPDATE ai_conversations SET model = ? WHERE id = ?', parameters: [model, id] },
    ]);
  }

  public async markShortened(id: ConversationId): Promise<void> {
    if (this.isPrivate(id)) {
      this.changePrivate(id, { isShortened: true });
      return;
    }
    await this.database.transaction([
      { sql: 'UPDATE ai_conversations SET is_shortened = 1 WHERE id = ?', parameters: [id] },
    ]);
  }

  public async delete(id: ConversationId): Promise<void> {
    if (this.isPrivate(id)) {
      this.privateOnes.delete(id);
      this.discarded.add(id);
      return;
    }
    await this.database.transaction([
      { sql: 'DELETE FROM ai_messages WHERE conversation_id = ?', parameters: [id] },
      { sql: 'DELETE FROM ai_conversations WHERE id = ?', parameters: [id] },
    ]);
  }

  /**
   * Whether a conversation was started in a private window, and so lives in memory only. One that
   * was discarded still counts, so nothing about it reaches the database afterwards.
   * @param id The conversation.
   * @returns Returns `true` when it is private.
   */
  public isPrivate(id: ConversationId): boolean {
    return this.privateOnes.has(id) || this.discarded.has(id);
  }

  private changePrivate(id: ConversationId, change: Partial<StoredConversation>, message?: ChatMessage): void {
    const kept: PrivateConversation | undefined = this.privateOnes.get(id);
    if (kept !== undefined) {
      this.privateOnes.set(id, {
        conversation: { ...kept.conversation, ...change },
        messages: message === undefined ? kept.messages : [...kept.messages, message],
      });
    }
  }
}
