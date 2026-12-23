import type { SavedWindow } from './session/saved-window';
import type { TabEntry } from './tab-entry';

/**
 * What one browser window was opened for, carried from the request to the window made for it.
 */
export interface WindowRequest {
  readonly isPrivate: boolean;
  /** The profile it browses in; a private window's is its opener's, for its bookmarks and passwords. */
  readonly profileId: string;
  /** The one address its first tab opens, if it was opened for one. */
  readonly url: string | undefined;
  /** The last session's window it restores, if any. */
  readonly saved: SavedWindow | undefined;
  /** A tab moved here from another window, its page still running, which the window starts with. */
  readonly moving?: MovingTab | undefined;
}

/** A tab on its way to a new window, and where the window opens. */
export interface MovingTab {
  readonly entry: TabEntry;
  /** Called once the new window has it. */
  readonly arrived: () => void;
  /** Where on the screen the tab was dropped, for the window's top left; the system's place when left out. */
  readonly at?: { readonly x: number; readonly y: number } | undefined;
}
