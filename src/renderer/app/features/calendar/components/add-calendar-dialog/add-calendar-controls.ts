import type { FormControl } from '@angular/forms';

/**
 * The add-calendar dialog's fields.
 */
export interface AddCalendarControls {
  readonly name: FormControl<string>;
  readonly color: FormControl<string>;
  readonly url: FormControl<string>;
  readonly calendarId: FormControl<string>;
  readonly holiday: FormControl<string>;
}
