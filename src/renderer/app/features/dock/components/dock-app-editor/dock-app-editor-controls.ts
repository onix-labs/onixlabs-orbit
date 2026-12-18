import type { FormControl } from '@angular/forms';

/**
 * The app editor's fields.
 */
export interface DockAppEditorControls {
  readonly name: FormControl<string>;
  readonly homeUrl: FormControl<string>;
  readonly userAgent: FormControl<string>;
  readonly unreadSource: FormControl<string>;
  readonly isMuted: FormControl<boolean>;
}
