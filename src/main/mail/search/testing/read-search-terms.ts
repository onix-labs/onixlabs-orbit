import type { SearchTerm } from './search-term';

/**
 * Reads the terms of a search as Gmail's or KQL's own reader would: quoted text is taken as
 * written, and `property:value` outside quotes narrows.
 * @param search The search.
 * @returns Returns its terms.
 * @throws Error on a bare word, bracket or loose quote, which only text that escaped its quotes makes.
 */
export function readSearchTerms(search: string): ReadonlyArray<SearchTerm> {
  const terms: Array<SearchTerm> = [];
  const term: RegExp = /\s*(?:([A-Za-z]+)(:|>=|<))?(?:"([^"]*)"|([\w/:.-]+))(?=\s|$)/y;
  while (term.lastIndex < search.trimEnd().length) {
    const start: number = term.lastIndex;
    const match: RegExpExecArray | null = term.exec(search);
    const property: string = match?.[1] ?? '';
    if (match === null || (property === '' && match[3] === undefined)) {
      throw new Error(`Not a term at ${String(start)}: ${search}`);
    }
    terms.push({ property, operator: match[2] ?? '', value: match[3] ?? match[4] ?? '' });
  }
  return terms;
}
