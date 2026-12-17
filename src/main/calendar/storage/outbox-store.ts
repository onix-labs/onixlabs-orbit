import type { CalendarEventId } from '@shared/calendar/models/calendar-event-id';
import type { CalendarId } from '@shared/calendar/models/calendar-id';
import { isCalendarEventId } from '@shared/calendar/models/is-calendar-event-id';
import { isCalendarId } from '@shared/calendar/models/is-calendar-id';
import type { ZodSafeParseResult } from 'zod';

import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';
import type { OutboxEntry } from './outbox-entry';
import type { EventField } from './event-field';
import { OutboxOperation } from './outbox-operation';
import type { OutboxPayload } from './outbox-payload';
import { outboxPayloadSchema } from './outbox-payload-schema';

const operations: ReadonlySet<string> = new Set<string>(Object.values(OutboxOperation));
const separateOperations: ReadonlySet<OutboxOperation> = new Set<OutboxOperation>([
  OutboxOperation.Respond,
  OutboxOperation.AddAttachment,
  OutboxOperation.RemoveAttachment,
]);

function isOperation(value: string): value is OutboxOperation {
  return operations.has(value);
}

/**
 * Changes waiting to be sent to calendar servers, in the order they were made.
 */
export class OutboxStore {
  public constructor(private readonly database: Database) {}

  /**
   * Queues a change. A change to an event that is still waiting to be created stays a create; a
   * delete of an event the server never saw cancels its create.
   * @param calendarId The calendar.
   * @param eventId The event.
   * @param operation The change.
   * @param payload What the change needs.
   */
  public async add(
    calendarId: CalendarId,
    eventId: CalendarEventId,
    operation: OutboxOperation,
    payload: OutboxPayload,
  ): Promise<void> {
    const waiting: ReadonlyArray<OutboxEntry> = (await this.forCalendar(calendarId)).filter(
      (entry: OutboxEntry): boolean => entry.eventId === eventId,
    );
    const isWaitingCreate: boolean = waiting.some(
      (entry: OutboxEntry): boolean => entry.operation === OutboxOperation.Create,
    );
    // Answers and files go on their own; only a change to the event itself can take in another.
    const waitingChange: OutboxEntry | undefined = waiting.find(
      (entry: OutboxEntry): boolean => !separateOperations.has(entry.operation),
    );
    if (operation === OutboxOperation.Update && waitingChange !== undefined) {
      // The waiting change sends the event as it is by then; what it is told changed must grow to
      // cover this change too, as an update sends only those parts (and the repeat only when told).
      if (waitingChange.operation === OutboxOperation.Update) {
        const fields: ReadonlyArray<EventField> | undefined =
          waitingChange.payload.fields === undefined || payload.fields === undefined
            ? undefined
            : [...new Set<EventField>([...waitingChange.payload.fields, ...payload.fields])];
        await this.database.transaction([
          {
            sql: 'UPDATE calendar_outbox SET payload = ? WHERE id = ?',
            parameters: [
              JSON.stringify({
                ...waitingChange.payload,
                repeat: payload.repeat ?? waitingChange.payload.repeat,
                fields,
              }),
              waitingChange.id,
            ],
          },
        ]);
      }
      return;
    }
    if (operation === OutboxOperation.Delete && isWaitingCreate) {
      await this.database.transaction([
        { sql: 'DELETE FROM calendar_outbox WHERE event_id = ?', parameters: [eventId] },
      ]);
      return;
    }
    await this.database.transaction([
      ...(operation === OutboxOperation.Delete
        ? [{ sql: 'DELETE FROM calendar_outbox WHERE event_id = ?', parameters: [eventId] }]
        : []),
      {
        sql: 'INSERT INTO calendar_outbox (calendar_id, event_id, operation, payload, created_at) VALUES (?, ?, ?, ?, ?)',
        parameters: [calendarId, eventId, operation, JSON.stringify(payload), new Date().toISOString()],
      },
    ]);
  }

  public async forCalendar(calendarId: CalendarId): Promise<ReadonlyArray<OutboxEntry>> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT * FROM calendar_outbox WHERE calendar_id = ? ORDER BY id',
      [calendarId],
    );
    return rows.flatMap((row: SqliteRow): ReadonlyArray<OutboxEntry> => {
      const entry: OutboxEntry | undefined = this.entryOf(row);
      return entry === undefined ? [] : [entry];
    });
  }

  /** Every waiting change, for finding the files they still name. */
  public async all(): Promise<ReadonlyArray<OutboxEntry>> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query('SELECT * FROM calendar_outbox ORDER BY id', []);
    return rows.flatMap((row: SqliteRow): ReadonlyArray<OutboxEntry> => {
      const entry: OutboxEntry | undefined = this.entryOf(row);
      return entry === undefined ? [] : [entry];
    });
  }

  public async count(): Promise<number> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      'SELECT COUNT(*) AS count FROM calendar_outbox',
      [],
    );
    return Number(rows[0]?.['count'] ?? 0);
  }

  public async remove(id: number): Promise<void> {
    await this.database.transaction([{ sql: 'DELETE FROM calendar_outbox WHERE id = ?', parameters: [id] }]);
  }

  public async recordFailure(id: number, error: string): Promise<void> {
    await this.database.transaction([
      {
        sql: 'UPDATE calendar_outbox SET attempts = attempts + 1, last_error = ? WHERE id = ?',
        parameters: [error.slice(0, 500), id],
      },
    ]);
  }

  private entryOf(row: SqliteRow): OutboxEntry | undefined {
    const calendarId: unknown = row['calendar_id'];
    const eventId: unknown = row['event_id'];
    const operation: string = String(row['operation']);
    if (!isCalendarId(calendarId) || !isCalendarEventId(eventId) || !isOperation(operation)) {
      return undefined;
    }
    let payload: OutboxPayload = {};
    try {
      const parsed: ZodSafeParseResult<OutboxPayload> = outboxPayloadSchema.safeParse(
        JSON.parse(String(row['payload'])),
      );
      payload = parsed.success ? parsed.data : {};
    } catch {
      payload = {};
    }
    const lastError: unknown = row['last_error'];
    return {
      id: Number(row['id']),
      calendarId,
      eventId,
      operation,
      payload,
      attempts: Number(row['attempts']),
      lastError: typeof lastError === 'string' ? lastError : undefined,
    };
  }
}
