/**
 * The app registrations Orbit signs in with, as a window may see them. The Google client secret is
 * kept with the other secrets and never sent to a window: only whether one is set.
 */
export interface SignInSettings {
  /** The Microsoft app registration's "Application (client) ID", or `''` when not set. */
  readonly microsoftClientId: string;
  /** Whether this build of Orbit carries its own Microsoft client id, so the user need not register an app. */
  readonly hasBuiltInMicrosoftClientId: boolean;
  /** The Google Cloud "Desktop app" OAuth client id, or `''` when not set. */
  readonly googleClientId: string;
  readonly hasGoogleClientSecret: boolean;
}
