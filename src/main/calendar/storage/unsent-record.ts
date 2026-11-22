import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import type { CalendarEventId } from '@shared/calendar/models/calendar-event-id';
import type { CalendarId } from '@shared/calendar/models/calendar-id';
import type { UnsentChangeKind } from '@shared/calendar/models/unsent-change-kind';

import type { OutboxOperation } from './outbox-operation';
import type { OutboxPayload } from './outbox-payload';

/**
 * A change taken out of the outbox because it could not be sent, kept until the user decides: the
 * queued change itself, so it can be sent again, and the user's version of the event.
 */
export interface UnsentRecord {
  readonly id: number;
  readonly kind: UnsentChangeKind;
  readonly calendarId: CalendarId;
  readonly eventId: CalendarEventId;
  readonly operation: OutboxOperation;
  readonly payload: OutboxPayload;
  /** The event as the user left it; absent for a delete. */
  readonly event?: CalendarEvent | undefined;
  readonly message: string;
  readonly createdAt: string;
}
