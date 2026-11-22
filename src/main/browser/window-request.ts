import type { SavedWindow } from './session/saved-window';

/**
 * What one browser window was opened for, carried from the request to the window made for it.
 */
export interface WindowRequest {
  readonly isPrivate: boolean;
  /** The one address its first tab opens, if it was opened for one. */
  readonly url: string | undefined;
  /** The last session's window it restores, if any. */
  readonly saved: SavedWindow | undefined;
}
