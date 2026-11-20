import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';

/**
 * An occurrence in the agenda.
 */
export interface AgendaEntry {
  readonly key: string;
  readonly occurrence: CalendarOccurrence;
  readonly time: string;
  readonly colorClass: string;
  readonly response: string;
}
