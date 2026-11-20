import type { FormControl } from '@angular/forms';

/**
 * The sign-in setup's fields: the app registrations Orbit signs in with.
 */
export interface SignInSetupControls {
  readonly microsoftClientId: FormControl<string>;
  readonly googleClientId: FormControl<string>;
  readonly googleClientSecret: FormControl<string>;
}
