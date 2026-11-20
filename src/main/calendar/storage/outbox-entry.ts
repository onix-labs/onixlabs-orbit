import type { CalendarEventId } from '@shared/calendar/models/calendar-event-id';
import type { CalendarId } from '@shared/calendar/models/calendar-id';

import type { OutboxOperation } from './outbox-operation';
import type { OutboxPayload } from './outbox-payload';

/**
 * One change waiting to reach a server. Changes are applied in Orbit at once and sent in order, so
 * the calendar works while offline.
 */
export interface OutboxEntry {
  readonly id: number;
  readonly calendarId: CalendarId;
  readonly eventId: CalendarEventId;
  readonly operation: OutboxOperation;
  readonly payload: OutboxPayload;
  readonly attempts: number;
  readonly lastError?: string | undefined;
}
