import type { FormControl } from '@angular/forms';

/**
 * The out-of-office window's fields. Times are on the computer's clock, as `YYYY-MM-DDTHH:MM`.
 */
export interface AutoReplyFormControls {
  readonly state: FormControl<string>;
  readonly startsAt: FormControl<string>;
  readonly endsAt: FormControl<string>;
  readonly subject: FormControl<string>;
  readonly message: FormControl<string>;
  readonly externalMessage: FormControl<string>;
  readonly audience: FormControl<string>;
}
