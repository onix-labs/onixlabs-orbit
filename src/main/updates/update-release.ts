/**
 * The newest Orbit that ONIXLabs has published.
 */
export interface UpdateRelease {
  readonly version: string;
  /** The version's own feed, which the updater downloads from. */
  readonly feedUrl: string;
}
