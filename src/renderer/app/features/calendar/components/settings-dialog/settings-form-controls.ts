import type { FormControl } from '@angular/forms';

/**
 * The calendar settings dialog's fields.
 */
export interface SettingsFormControls {
  readonly weekStart: FormControl<string>;
  readonly monday: FormControl<boolean>;
  readonly tuesday: FormControl<boolean>;
  readonly wednesday: FormControl<boolean>;
  readonly thursday: FormControl<boolean>;
  readonly friday: FormControl<boolean>;
  readonly saturday: FormControl<boolean>;
  readonly sunday: FormControl<boolean>;
  readonly workStart: FormControl<string>;
  readonly workEnd: FormControl<string>;
  readonly defaultCalendarId: FormControl<string>;
  readonly timeZone: FormControl<string>;
  readonly reminder: FormControl<string>;
  readonly defaultView: FormControl<string>;
  readonly showWeekNumbers: FormControl<boolean>;
  readonly secondTimeZone: FormControl<string>;
  readonly density: FormControl<string>;
  readonly startHour: FormControl<string>;
}
