import { FiltersEngine } from '@ghostery/adblocker';

/**
 * Builds Ghostery's matching engine from filter lists, on their network rules only: nothing that
 * changes pages, no content security policies, no HTML filtering.
 * @param lists The lists' text.
 * @returns Returns the engine.
 */
export function parseFilterLists(lists: ReadonlyArray<string>): FiltersEngine {
  return FiltersEngine.parse(lists.join('\n'), {
    loadCosmeticFilters: false,
    loadNetworkFilters: true,
    enableCompression: false,
    enableHtmlFiltering: false,
    loadCSPFilters: false,
  });
}
