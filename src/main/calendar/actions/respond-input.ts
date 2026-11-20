import type { CalendarEventId } from '@shared/calendar/models/calendar-event-id';
import type { InvitationResponse } from '@shared/calendar/models/invitation-response';

/**
 * The input of `calendar.respond-to-invitation`.
 */
export interface RespondInput {
  readonly eventId: CalendarEventId;
  readonly response: InvitationResponse;
  readonly comment?: string | undefined;
}
