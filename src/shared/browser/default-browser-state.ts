/**
 * Whether Orbit is the computer's web browser.
 */
export interface DefaultBrowserState {
  readonly isDefault: boolean;
  /** Whether Orbit can become it from here: only the installed app can. */
  readonly canChange: boolean;
}
