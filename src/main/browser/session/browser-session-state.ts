import type { SavedWindow } from './saved-window';

/**
 * What the user had open, restored on the next launch. Private windows are never saved.
 */
export interface BrowserSessionState {
  readonly version: 2;
  /** Every ordinary window that was open, oldest first. */
  readonly windows: ReadonlyArray<SavedWindow>;
  /** The windows closed, oldest first, so one can be reopened from the History menu. */
  readonly closedWindows?: ReadonlyArray<SavedWindow> | undefined;
}
