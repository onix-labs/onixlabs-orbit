import type { FormControl } from '@angular/forms';

/**
 * The connection form's fields.
 */
export interface ConnectionFormControls {
  readonly preset: FormControl<string>;
  readonly label: FormControl<string>;
  readonly baseUrl: FormControl<string>;
  readonly apiKey: FormControl<string>;
  readonly defaultModel: FormControl<string>;
  readonly models: FormControl<string>;
}
