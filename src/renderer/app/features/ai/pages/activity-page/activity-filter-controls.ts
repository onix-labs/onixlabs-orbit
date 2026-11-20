import type { FormControl } from '@angular/forms';

/**
 * The activity log's filters. Empty means "all".
 */
export interface ActivityFilterControls {
  readonly agent: FormControl<string>;
  readonly decision: FormControl<string>;
  readonly text: FormControl<string>;
}
