import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import type { InvitationResponse } from '@shared/calendar/models/invitation-response';

/**
 * An answer the user gave an invitation in the list.
 */
export interface InvitationAnswer {
  readonly occurrence: CalendarOccurrence;
  readonly response: InvitationResponse;
}
