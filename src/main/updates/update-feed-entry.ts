/**
 * One version in an update feed, and where to download it.
 */
export interface UpdateFeedEntry {
  readonly version: string;
  readonly updateTo: { readonly version: string; readonly url: string };
}
