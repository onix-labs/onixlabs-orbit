/**
 * Which browsing data to clear.
 */
export interface BrowsingDataChoice {
  readonly history: boolean;
  /** History from this time on (ms since the epoch) is cleared; `undefined` clears all of it. */
  readonly historySince?: number | undefined;
  readonly siteData: boolean;
  readonly cache: boolean;
  readonly permissions: boolean;
  readonly zoom: boolean;
}
