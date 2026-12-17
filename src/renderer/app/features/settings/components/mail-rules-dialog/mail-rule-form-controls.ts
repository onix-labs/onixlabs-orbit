import type { FormControl } from '@angular/forms';

/**
 * The rule editor's fields. Folder and label fields hold a folder id, or an empty string for none.
 */
export interface MailRuleFormControls {
  readonly name: FormControl<string>;
  readonly isEnabled: FormControl<boolean>;
  readonly from: FormControl<string>;
  readonly to: FormControl<string>;
  readonly subjectContains: FormControl<string>;
  readonly hasAttachment: FormControl<boolean>;
  readonly moveTo: FormControl<string>;
  readonly label: FormControl<string>;
  readonly markRead: FormControl<boolean>;
  readonly flag: FormControl<boolean>;
  readonly delete: FormControl<boolean>;
  readonly forwardTo: FormControl<string>;
  readonly stopProcessing: FormControl<boolean>;
}
