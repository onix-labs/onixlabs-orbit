import type { CalendarEvent } from '@shared/calendar/models/calendar-event';

/**
 * What importing an invitation did.
 */
export interface ImportInvitationResult {
  readonly event?: CalendarEvent | undefined;
  /** True when the invitation was new to Orbit; false when a calendar already had it. */
  readonly isNew: boolean;
  /** True when the file cancelled a meeting and Orbit removed it. */
  readonly isCancelled: boolean;
}
