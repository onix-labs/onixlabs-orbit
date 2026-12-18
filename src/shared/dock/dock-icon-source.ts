/**
 * Where a docked app's icon comes from, as the user chose in its settings.
 */
export enum DockIconSource {
  /** The site's sharpest icon: from its page's icon links or its web app manifest, else its favicon. */
  AppIcon = 'app-icon',
  /** The small icon the site's page shows in a tab, as a browser tab shows it. */
  Favicon = 'favicon',
  /** A picture the user chose; the site's icons never replace it. */
  Chosen = 'chosen',
}
