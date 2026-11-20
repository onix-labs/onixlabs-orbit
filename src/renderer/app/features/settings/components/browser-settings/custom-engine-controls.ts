import type { FormControl } from '@angular/forms';

/**
 * The browser settings' custom search engine form: its address, with `%s` where the words go.
 */
export interface CustomEngineControls {
  readonly customUrl: FormControl<string>;
}
