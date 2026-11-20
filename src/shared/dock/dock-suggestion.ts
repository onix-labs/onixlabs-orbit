/**
 * A site offered when docking a new app.
 */
export interface DockSuggestion {
  readonly name: string;
  readonly homeUrl: string;
  /** A Tabler icon shown for the suggestion; the app uses the site's own icon once docked. */
  readonly icon: string;
}
