import type { FormControl } from '@angular/forms';

/**
 * The event dialog's fields.
 */
export interface EventFormControls {
  readonly title: FormControl<string>;
  readonly calendarId: FormControl<string>;
  readonly isAllDay: FormControl<boolean>;
  readonly startDate: FormControl<string>;
  readonly startTime: FormControl<string>;
  readonly endDate: FormControl<string>;
  readonly endTime: FormControl<string>;
  readonly timeZone: FormControl<string>;
  /** The zone the event ends in, or empty for the start's. */
  readonly endTimeZone: FormControl<string>;
  readonly repeat: FormControl<string>;
  readonly location: FormControl<string>;
  readonly onlineMeetingUrl: FormControl<string>;
  readonly notes: FormControl<string>;
  readonly reminder: FormControl<string>;
  /** A {@link ShowAs}, or empty for the server's default (busy). */
  readonly showAs: FormControl<string>;
  readonly isPrivate: FormControl<boolean>;
  readonly scope: FormControl<string>;
}
