import type { FormControl } from '@angular/forms';

/**
 * The form that gives another site another identity: the site's host pattern, and the identity.
 */
export interface UserAgentRuleControls {
  readonly host: FormControl<string>;
  readonly preset: FormControl<string>;
}
