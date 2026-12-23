import type { WindowLock } from '@shared/browser/window-lock';

import type { ClosedTab } from '../closed-tab';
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
  /** The tabs closed in it, oldest first, so ⇧⌘T reopens them after a restart. */
  readonly closedTabs?: ReadonlyArray<ClosedTab> | undefined;
  /** The profile it is in; the first one when left out, as every window was before there were others. */
  readonly profileId?: string | undefined;
}
