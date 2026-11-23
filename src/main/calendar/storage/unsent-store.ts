import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import { calendarEventSchema } from '@shared/calendar/models/calendar-event-schema';
import type { CalendarEventId } from '@shared/calendar/models/calendar-event-id';
import { isCalendarEventId } from '@shared/calendar/models/is-calendar-event-id';
import { isCalendarId } from '@shared/calendar/models/is-calendar-id';
import { UnsentChangeKind } from '@shared/calendar/models/unsent-change-kind';
import type { ZodSafeParseResult } from 'zod';

import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';
import { OutboxOperation } from './outbox-operation';
import type { OutboxPayload } from './outbox-payload';
import { outboxPayloadSchema } from './outbox-payload-schema';
import type { UnsentDraft } from './unsent-draft';
import type { UnsentRecord } from './unsent-record';

const operations: ReadonlySet<string> = new Set<string>(Object.values(OutboxOperation));
const kinds: ReadonlySet<string> = new Set<string>(Object.values(UnsentChangeKind));

function isOperation(value: string): value is OutboxOperation {
  return operations.has(value);
}

function isKind(value: string): value is UnsentChangeKind {
  return kinds.has(value);
}

function parsedJson(text: unknown): unknown {
  if (typeof text !== 'string') {
    return undefined;
  }
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/**
 * Changes that could not reach a server (a clash, or one refused too often), kept for the user to
 * settle. Each row is read back through the same checks as the outbox and the events.
 */
export class UnsentStore {
  public constructor(private readonly database: Database) {}

  public async add(draft: UnsentDraft): Promise<void> {
    await this.database.transaction([
      {
        sql: `INSERT INTO calendar_unsent (kind, calendar_id, event_id, operation, payload, event_data, message, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        parameters: [
          draft.kind,
          draft.calendarId,
          draft.eventId,
          draft.operation,
          JSON.stringify(draft.payload),
          draft.event === undefined ? null : JSON.stringify(draft.event),
          draft.message.slice(0, 500),
          new Date().toISOString(),
        ],
      },
    ]);
  }

  public async list(): Promise<ReadonlyArray<UnsentRecord>> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query('SELECT * FROM calendar_unsent ORDER BY id', []);
    return rows.flatMap((row: SqliteRow): ReadonlyArray<UnsentRecord> => {
      const record: UnsentRecord | undefined = this.recordOf(row);
      return record === undefined ? [] : [record];
    });
  }

  public async get(id: number): Promise<UnsentRecord | undefined> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query('SELECT * FROM calendar_unsent WHERE id = ?', [
      id,
    ]);
    const row: SqliteRow | undefined = rows[0];
    return row === undefined ? undefined : this.recordOf(row);
  }

  /** The events showing a version the account refused, so the views can mark them. */
  public async failedEventIds(): Promise<ReadonlySet<CalendarEventId>> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT event_id FROM calendar_unsent WHERE kind = ?',
      [UnsentChangeKind.Failed],
    );
    return new Set<CalendarEventId>(
      rows.flatMap((row: SqliteRow): ReadonlyArray<CalendarEventId> => {
        const id: unknown = row['event_id'];
        return isCalendarEventId(id) ? [id] : [];
      }),
    );
  }

  /** Forgets refused changes to an event once a later change to it was sent. */
  public async removeFailed(eventId: CalendarEventId): Promise<void> {
    await this.database.transaction([
      {
        sql: 'DELETE FROM calendar_unsent WHERE event_id = ? AND kind = ?',
        parameters: [eventId, UnsentChangeKind.Failed],
      },
    ]);
  }

  public async remove(id: number): Promise<void> {
    await this.database.transaction([{ sql: 'DELETE FROM calendar_unsent WHERE id = ?', parameters: [id] }]);
  }

  private recordOf(row: SqliteRow): UnsentRecord | undefined {
    const calendarId: unknown = row['calendar_id'];
    const eventId: unknown = row['event_id'];
    const operation: string = String(row['operation']);
    const kind: string = String(row['kind']);
    if (!isCalendarId(calendarId) || !isCalendarEventId(eventId) || !isOperation(operation) || !isKind(kind)) {
      return undefined;
    }
    const payload: ZodSafeParseResult<OutboxPayload> = outboxPayloadSchema.safeParse(parsedJson(row['payload']));
    const event: ZodSafeParseResult<CalendarEvent> = calendarEventSchema.safeParse(parsedJson(row['event_data']));
    return {
      id: Number(row['id']),
      kind,
      calendarId,
      eventId,
      operation,
      payload: payload.success ? payload.data : {},
      event: event.success ? event.data : undefined,
      message: String(row['message']),
      createdAt: String(row['created_at']),
    };
  }
}
