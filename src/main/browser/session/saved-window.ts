import type { WindowLock } from '@shared/browser/window-lock';

import type { SavedTab } from '../saved-tab';
import type { WindowPlacement } from './window-placement';

/**
 * One window as it was left: where it was, its tabs, and its lock.
 */
export interface SavedWindow {
  readonly placement: WindowPlacement | undefined;
  readonly tabs: ReadonlyArray<SavedTab>;
  readonly activeIndex: number;
  readonly lock: WindowLock | undefined;
}
