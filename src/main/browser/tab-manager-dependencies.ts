import type { HistoryRecorder } from './history-recorder';
import type { PageViewFactory } from './page-view-factory';
import type { TabEvents } from './tab-events';
import type { TabIdSource } from './tab-id-source';
import type { ZoomLevels } from './zoom-levels';

/**
 * What a window's tab manager works with.
 */
export interface TabManagerDependencies {
  readonly views: PageViewFactory;
  readonly ids: TabIdSource;
  readonly homePage: () => string;
  /** The address a new tab opens, or `undefined` for Orbit's new tab page. */
  readonly newTabUrl: () => string | undefined;
  /** The search page in use, with `%s` where the words go; the user can change it at any time. */
  readonly searchUrl: () => string;
  readonly events: TabEvents;
  readonly history: HistoryRecorder;
  readonly zoom: ZoomLevels;
  readonly isPrivate: boolean;
}
