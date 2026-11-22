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
  readonly repeat: FormControl<string>;
  readonly repeatEnd: FormControl<string>;
  readonly repeatCount: FormControl<string>;
  readonly repeatUntil: FormControl<string>;
  /** The Custom… builder: every this many… */
  readonly customInterval: FormControl<string>;
  /** …days, weeks, months or years (a {@link RecurrenceFrequency}). */
  readonly customFrequency: FormControl<string>;
  /** For months and years: on the day of the month or the weekday of it (a {@link MonthlyRepeat}). */
  readonly customMonthly: FormControl<string>;
  readonly location: FormControl<string>;
  readonly onlineMeetingUrl: FormControl<string>;
  readonly attendee: FormControl<string>;
  readonly notes: FormControl<string>;
  readonly reminder: FormControl<string>;
  /** A {@link ShowAs}, or empty for the server's default (busy). */
  readonly showAs: FormControl<string>;
  readonly isPrivate: FormControl<boolean>;
  readonly scope: FormControl<string>;
}
