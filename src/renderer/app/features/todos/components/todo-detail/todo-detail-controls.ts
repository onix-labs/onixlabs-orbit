import type { FormControl } from '@angular/forms';

/**
 * The detail pane's fields. Times are as the native inputs write them: `YYYY-MM-DD`, `HH:MM` and
 * `YYYY-MM-DDTHH:MM` on the computer's clock; empty means none.
 */
export interface TodoDetailControls {
  readonly title: FormControl<string>;
  readonly notes: FormControl<string>;
  readonly dueDate: FormControl<string>;
  readonly dueTime: FormControl<string>;
  readonly timeZone: FormControl<string>;
  readonly startDate: FormControl<string>;
  readonly reminder: FormControl<string>;
  readonly repeat: FormControl<string>;
  readonly interval: FormControl<string>;
  readonly listId: FormControl<string>;
  readonly newStep: FormControl<string>;
  readonly newTag: FormControl<string>;
}
