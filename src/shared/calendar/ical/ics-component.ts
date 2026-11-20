import type { IcsProperty } from './ics-property';

/**
 * A `BEGIN:…`/`END:…` block of an iCalendar file (VCALENDAR, VEVENT, VALARM, VTIMEZONE…).
 */
export interface IcsComponent {
  readonly name: string;
  readonly properties: ReadonlyArray<IcsProperty>;
  readonly components: ReadonlyArray<IcsComponent>;
}
