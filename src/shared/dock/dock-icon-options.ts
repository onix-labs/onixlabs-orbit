/**
 * The icons a docked app's site offers now, for the user to choose between in the app's settings.
 * Each is a `data:` image, left out when the site's page has not offered it.
 */
export interface DockIconOptions {
  /** The site's sharp icon, left out when it has none larger than its favicon. */
  readonly appIcon?: string | undefined;
  /** The page's favicon. */
  readonly favicon?: string | undefined;
}
