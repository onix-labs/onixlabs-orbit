import type { FormControl } from '@angular/forms';

/**
 * The list settings dialog's fields.
 */
export interface ListSettingsControls {
  readonly name: FormControl<string>;
  readonly colour: FormControl<string>;
  readonly icon: FormControl<string>;
  /** The service to link to, or to move to. */
  readonly service: FormControl<string>;
  readonly accountId: FormControl<string>;
  /** The service's list to link to; empty for a new one. */
  readonly remoteListId: FormControl<string>;
}
