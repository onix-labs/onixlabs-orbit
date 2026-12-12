import type { FormControl } from '@angular/forms';

/**
 * The calendar-server dialog's fields. The server address and user name may be left empty.
 */
export interface CalendarServerControls {
  readonly email: FormControl<string>;
  readonly password: FormControl<string>;
  readonly serverUrl: FormControl<string>;
  readonly username: FormControl<string>;
  readonly allowsUnencrypted: FormControl<boolean>;
}
