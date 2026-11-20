import type { SavedTab } from './saved-tab';

/**
 * A window's tabs as a session keeps them, and which one was showing.
 */
export interface SavedTabs {
  readonly tabs: ReadonlyArray<SavedTab>;
  readonly activeIndex: number;
}
