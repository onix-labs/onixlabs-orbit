/**
 * Which browsing data to clear.
 */
export interface BrowsingDataChoice {
  readonly history: boolean;
  readonly siteData: boolean;
  readonly cache: boolean;
  readonly permissions: boolean;
  readonly zoom: boolean;
}
