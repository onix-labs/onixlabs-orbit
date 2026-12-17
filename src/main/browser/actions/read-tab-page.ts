import { isTabId } from '@shared/browser/is-tab-id';
import type { TabId } from '@shared/browser/tab-id';
import type { TabState } from '@shared/browser/tab-state';

import type { PageTextReader } from '../page-text/page-text-reader';
import type { PageTextResult } from '../page-text/page-text-result';
import { BrowserActionError } from './browser-action-error';
import type { BrowserActionTarget } from './browser-action-target';
import type { ReadPageInput } from './read-page-input';
import type { ReadPageResult } from './read-page-result';

const defaultTextLength: number = 20_000;

/**
 * Reads the visible text of one of the target's tabs, as untrusted text.
 * @param target The windows whose tabs may be read.
 * @param reader Reads a page's text.
 * @param input The tab, and the most text to read.
 * @returns Returns the page's address, title and text.
 */
export async function readTabPage(
  target: BrowserActionTarget,
  reader: PageTextReader,
  input: ReadPageInput,
): Promise<ReadPageResult> {
  if (!isTabId(input.tabId)) {
    throw new BrowserActionError('Not a tab id.');
  }
  const tabId: TabId = input.tabId;
  const tab: TabState | undefined = target.findTab(tabId);
  const contentsId: number | undefined = target.contentsOf(tabId);
  if (tab === undefined || contentsId === undefined) {
    throw new BrowserActionError('There is no such tab.');
  }
  if (tab.internalPage !== undefined || tab.error !== undefined || tab.isLoading) {
    throw new BrowserActionError('The tab is not showing a loaded web page.');
  }
  const read: PageTextResult = await reader.read(contentsId, input.maxLength ?? defaultTextLength);
  return {
    tabId: tab.id,
    url: tab.url,
    title: tab.title,
    text: read.text,
    isTruncated: read.isTruncated,
    isUntrusted: true,
  };
}
