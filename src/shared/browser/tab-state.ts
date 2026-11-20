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
}
