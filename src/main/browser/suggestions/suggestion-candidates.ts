import type { VisitedPage } from '../history/visited-page';
import type { BookmarkMatch } from './bookmark-match';

/**
 * What each source suggested for what was typed.
 */
export interface SuggestionCandidates {
  readonly bookmarks: ReadonlyArray<BookmarkMatch>;
  readonly history: ReadonlyArray<VisitedPage>;
  /** The search engine's phrases. */
  readonly phrases: ReadonlyArray<string>;
}
