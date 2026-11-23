import { isWebUrl } from './is-web-url';
import type { TabHistory } from './tab-history';

/** As many pages back and forward as a tab keeps. */
export const mostHistoryEntries: number = 50;
const longestTitle: number = 500;

/**
 * Keeps what of a tab's back and forward list may be kept: web pages only, with their titles cut
 * short, no more than fifty about the page shown. A list whose shown page isn't a web page, or that
 * isn't a list at all, is dropped.
 * @param entries The pages, oldest first.
 * @param index The one shown.
 * @returns Returns the history, or `undefined` when there is nothing to keep.
 */
export function keepTabHistory(
  entries: ReadonlyArray<{ readonly url: string; readonly title: string }>,
  index: number,
): TabHistory | undefined {
  const shown: { readonly url: string } | undefined = entries[index];
  if (shown === undefined || !Number.isInteger(index) || !isWebUrl(shown.url)) {
    return undefined;
  }
  const kept: Array<{ readonly url: string; readonly title: string }> = [];
  let keptIndex: number = 0;
  entries.forEach((entry: { readonly url: string; readonly title: string }, position: number): void => {
    if (position === index) {
      keptIndex = kept.length;
    }
    if (isWebUrl(entry.url)) {
      kept.push({ url: entry.url, title: entry.title.slice(0, longestTitle) });
    }
  });
  const start: number = Math.max(
    0,
    Math.min(keptIndex - Math.floor(mostHistoryEntries / 2), kept.length - mostHistoryEntries),
  );
  return { entries: kept.slice(start, start + mostHistoryEntries), index: keptIndex - start };
}
