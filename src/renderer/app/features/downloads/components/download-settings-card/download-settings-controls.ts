import type { FormControl } from '@angular/forms';

/**
 * The download settings the user can switch.
 */
export interface DownloadSettingsControls {
  readonly askWhereToSave: FormControl<boolean>;
  readonly openSafeFilesWhenDone: FormControl<boolean>;
}
