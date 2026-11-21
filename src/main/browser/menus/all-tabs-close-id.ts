import type { TabId } from '@shared/browser/tab-id';

/**
 * The id of a tab's close button in the list of tabs.
 * @param tabId The tab.
 * @returns Returns the id.
 */
export function allTabsCloseId(tabId: TabId): string {
  return `close:${tabId}`;
}
