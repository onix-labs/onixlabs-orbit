import type { AttachedItem } from '@shared/ai/attached-item';
import { AttachmentKind } from '@shared/ai/attachment-kind';
import type { TabState } from '@shared/browser/tab-state';

/**
 * The page on screen, as the assistant's "Ask" button attaches it to a question. Orbit's own pages
 * (new tab, settings) and error pages are not web pages, so there is nothing to attach.
 * @param tab The active tab, if any.
 * @returns Returns the item to attach, or `undefined` when no web page is showing.
 */
export function attachedPage(tab: TabState | undefined): AttachedItem | undefined {
  if (tab === undefined || tab.internalPage !== undefined || tab.error !== undefined || tab.url === '') {
    return undefined;
  }
  return { kind: AttachmentKind.Page, id: tab.id, accountId: undefined, title: tab.title === '' ? tab.url : tab.title };
}
