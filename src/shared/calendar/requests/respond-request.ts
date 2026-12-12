import type { CalendarEventId } from '../models/calendar-event-id';
import type { InvitationResponse } from '../models/invitation-response';

/**
 * Answers an invitation.
 */
export interface RespondRequest {
  readonly eventId: CalendarEventId;
  readonly response: InvitationResponse;
  readonly comment?: string | undefined;
  /** A new time to propose to the organiser (Outlook only), as ISO instants. */
  readonly proposedStart?: string | undefined;
  readonly proposedEnd?: string | undefined;
}
