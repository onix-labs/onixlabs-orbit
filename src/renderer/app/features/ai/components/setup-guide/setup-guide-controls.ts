import type { FormControl } from '@angular/forms';

/**
 * What the setup asks for as text: the service, its key, the agent to try and the first question.
 */
export interface SetupGuideControls {
  readonly preset: FormControl<string>;
  readonly apiKey: FormControl<string>;
  readonly agent: FormControl<string>;
  readonly question: FormControl<string>;
}
