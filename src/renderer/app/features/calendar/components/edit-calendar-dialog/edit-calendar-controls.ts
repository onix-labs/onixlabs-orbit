import type { FormControl } from '@angular/forms';

/**
 * The edit-calendar dialog's fields.
 */
export interface EditCalendarControls {
  readonly name: FormControl<string>;
}
