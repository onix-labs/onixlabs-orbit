import type { InternalPage } from '@shared/browser/internal-page';

import type { TabHistory } from './tab-history';

/**
 * How the tab manager opens a tab.
 */
export interface OpenTabOptions {
  /** Shows the tab at once. */
  readonly activate: boolean;
  readonly isPinned?: boolean | undefined;
  /** The title to show until the page tells its own. */
  readonly title?: string | undefined;
  /** Waits to load the page until the tab is first shown, as restored tabs do. */
  readonly lazy?: boolean | undefined;
  /** Shows one of Orbit's own pages instead of a website. */
  readonly internalPage?: InternalPage | undefined;
  /** The back and forward list to load (with `lazy`, when first shown). */
  readonly history?: TabHistory | undefined;
}
