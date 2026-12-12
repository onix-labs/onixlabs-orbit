import type { ListSuggestion } from './list-suggestion';
import { normaliseListName } from './normalise-list-name';

/**
 * The lists that could finish the `/list` token being typed at the end of a quick-add line, such
 * as "Buy milk /sho" offering "Shopping". Once a space follows a whole name, only longer names
 * that go on from it are offered ("/Shopping " still offers "Shopping list").
 * @param text The line so far.
 * @param listNames Every list's name, in the order to offer them.
 * @returns Returns the lists, each with the line it would make.
 */
export function suggestLists(text: string, listNames: ReadonlyArray<string>): ReadonlyArray<ListSuggestion> {
  const token: RegExpExecArray | null = /(^|\s)\/([^/]*)$/.exec(text);
  if (token === null) {
    return [];
  }
  const typed: string = token[2] ?? '';
  const partial: string = normaliseListName(typed);
  const prefix: string = /\s$/.test(typed) && partial !== '' ? `${partial} ` : partial;
  const before: string = text.slice(0, token.index + (token[1] ?? '').length);
  return listNames
    .filter((name: string): boolean => normaliseListName(name).startsWith(prefix))
    .map((name: string): ListSuggestion => ({ name, text: `${before}/${name} ` }));
}
