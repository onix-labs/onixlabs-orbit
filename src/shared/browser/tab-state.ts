import type { InternalPage } from './internal-page';
import type { PageError } from './page-error';
import type { TabId } from './tab-id';

/**
 * What a window shows about one tab.
 */
export interface TabState {
  readonly id: TabId;
  readonly url: string;
  readonly title: string;
  readonly faviconUrl: string | undefined;
  readonly isLoading: boolean;
  readonly canGoBack: boolean;
  readonly canGoForward: boolean;
  readonly isPinned: boolean;
  /** Whether the tab is playing sound right now. */
  readonly isAudible: boolean;
  readonly isMuted: boolean;
  /** The page's zoom, where 1 is actual size. */
  readonly zoomFactor: number;
  /** How many ads and trackers were blocked on the page it shows now. */
  readonly blockedCount: number;
  /** Whether the page looks like an article, so reader view is offered. */
  readonly isReaderable?: boolean | undefined;
  /** Set when the tab shows one of Orbit's own pages instead of a website. */
  readonly internalPage: InternalPage | undefined;
  /** Set when the page failed to load; Orbit shows why in its place. */
  readonly error: PageError | undefined;
}
