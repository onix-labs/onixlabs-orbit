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
  readonly location: FormControl<string>;
  readonly onlineMeetingUrl: FormControl<string>;
  readonly attendee: FormControl<string>;
  readonly notes: FormControl<string>;
  readonly reminder: FormControl<string>;
  readonly scope: FormControl<string>;
}
