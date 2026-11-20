import type { FormControl } from '@angular/forms';

/**
 * The "import from a service" dialog's fields.
 */
export interface ImportRemoteControls {
  readonly service: FormControl<string>;
  readonly accountId: FormControl<string>;
  readonly remoteListId: FormControl<string>;
}
