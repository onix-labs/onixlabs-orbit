/**
 * The input of the `browser.list-dock-apps` action.
 */
export interface ListDockAppsInput {
  /** Includes the apps the user muted; they are left out unless asked for. */
  readonly includeMuted?: boolean | undefined;
}
