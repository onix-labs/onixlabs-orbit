import type { FormControl } from '@angular/forms';

/**
 * The fields of a browser profile being made or changed.
 */
export interface ProfileControls {
  readonly name: FormControl<string>;
}
