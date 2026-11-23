import type { TabListing } from './tab-listing';

/**
 * Finds tabs by their title or address: every word typed must appear in one or the other, in any
 * case. The window's own tabs come first, then the others, each in their order.
 * @param tabs The tabs.
 * @param query What was typed.
 * @returns Returns the tabs that match.
 */
export function findTabs(tabs: ReadonlyArray<TabListing>, query: string): ReadonlyArray<TabListing> {
  const words: ReadonlyArray<string> = query
    .toLowerCase()
    .split(/\s+/)
    .filter((word: string): boolean => word !== '');
  const matching: ReadonlyArray<TabListing> = tabs.filter((tab: TabListing): boolean => {
    const text: string = `${tab.title} ${tab.url}`.toLowerCase();
    return words.every((word: string): boolean => text.includes(word));
  });
  return [
    ...matching.filter((tab: TabListing): boolean => tab.isThisWindow),
    ...matching.filter((tab: TabListing): boolean => !tab.isThisWindow),
  ];
}
