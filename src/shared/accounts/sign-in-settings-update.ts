/**
 * A change to the app registrations. Fields left out stay as they are; `''` clears one.
 */
export interface SignInSettingsUpdate {
  readonly microsoftClientId?: string | undefined;
  readonly googleClientId?: string | undefined;
  readonly googleClientSecret?: string | undefined;
}
