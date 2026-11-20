import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';

/**
 * An invitation in the list, with its date and time written out.
 */
export interface InvitationRow {
  readonly occurrence: CalendarOccurrence;
  readonly when: string;
  readonly colorClass: string;
}
