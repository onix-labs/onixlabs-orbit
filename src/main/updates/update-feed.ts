import type { UpdateFeedEntry } from './update-feed-entry';

/**
 * What `scripts/update-feed.mjs` publishes with each release (`update-mac.json`), in the shape
 * Electron's updater reads.
 */
export interface UpdateFeed {
  readonly currentRelease: string;
  readonly releases: ReadonlyArray<UpdateFeedEntry>;
}
