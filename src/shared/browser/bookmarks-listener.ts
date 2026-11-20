import type { Bookmarks } from './bookmarks';

/**
 * Receives the bookmark tree each time it changes, in any window.
 */
export type BookmarksListener = (bookmarks: Bookmarks) => void;
