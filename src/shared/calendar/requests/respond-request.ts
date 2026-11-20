import type { CalendarEventId } from '../models/calendar-event-id';
import type { InvitationResponse } from '../models/invitation-response';

/**
 * Answers an invitation.
 */
export interface RespondRequest {
  readonly eventId: CalendarEventId;
  readonly response: InvitationResponse;
  readonly comment?: string | undefined;
}
