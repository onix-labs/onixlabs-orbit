import type { TabId } from '@shared/browser/tab-id';

/**
 * The id of a tab's line in the list of tabs, which shows it.
 * @param tabId The tab.
 * @returns Returns the id.
 */
export function allTabsShowId(tabId: TabId): string {
  return `show:${tabId}`;
}
