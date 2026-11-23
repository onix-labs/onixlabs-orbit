import type { SearchShortcut } from './search-shortcut';
import type { SearchShortcutMatch } from './search-shortcut-match';

/**
 * Reads a search shortcut from what was typed: a keyword, a space, and the words to search for.
 * @param input What was typed.
 * @param shortcuts The shortcuts.
 * @returns Returns the shortcut and its search page for the words, or `undefined` when the input
 * isn't one.
 */
export function matchSearchShortcut(
  input: string,
  shortcuts: ReadonlyArray<SearchShortcut>,
): SearchShortcutMatch | undefined {
  const match: RegExpExecArray | null = /^(\S+)\s+(\S.*)$/.exec(input.trim());
  const keyword: string | undefined = match?.[1]?.toLowerCase();
  const words: string | undefined = match?.[2];
  const shortcut: SearchShortcut | undefined = shortcuts.find(
    (candidate: SearchShortcut): boolean => candidate.keyword === keyword,
  );
  if (shortcut === undefined || words === undefined) {
    return undefined;
  }
  return { shortcut, words, url: shortcut.url.replace('%s', encodeURIComponent(words)) };
}
