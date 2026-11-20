import type { FormControl } from '@angular/forms';

/**
 * The browser settings' form: the page new windows open on.
 */
export interface HomePageControls {
  readonly homePage: FormControl<string>;
}
