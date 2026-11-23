import type { FilterListSource } from './filter-list-source';
import { networkFiltersOf } from './network-filters-of';

/** Far more than either list needs (about 2 MB each); anything larger is not the list. */
export const maximumFilterListBytes: number = 10 * 1024 * 1024;
/** Far fewer rules than either list has; a list with fewer is damaged or cut short. */
const fewestRules: number = 5000;

/**
 * Checks that a downloaded filter list is the list it should be before Orbit blocks with it: no
 * larger than a list can be, starting with the Adblock Plus header, naming itself as expected, and
 * with as many rules as a whole list has. A list that fails is never used; the one before it stays.
 * @param text What was downloaded.
 * @param source The list it should be.
 * @returns Returns its network rules, or `undefined` when it isn't the list.
 */
export function checkFilterList(text: string, source: FilterListSource): string | undefined {
  if (Buffer.byteLength(text, 'utf8') > maximumFilterListBytes || !text.startsWith('[Adblock Plus')) {
    return undefined;
  }
  const header: ReadonlyArray<string> = text.slice(0, 4096).split(/\r?\n/);
  if (!header.some((line: string): boolean => line.trim() === `! Title: ${source.title}`)) {
    return undefined;
  }
  const filters: string = networkFiltersOf(text);
  const rules: number = filters
    .split('\n')
    .filter((line: string): boolean => !line.startsWith('!') && !line.startsWith('[')).length;
  return rules >= fewestRules ? filters : undefined;
}
