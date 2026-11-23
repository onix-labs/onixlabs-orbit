import { matchSearchShortcut } from './match-search-shortcut';
import { resolveAddress } from './resolve-address';
import type { SearchShortcut } from './search-shortcut';
import type { SearchShortcutMatch } from './search-shortcut-match';

/**
 * Turns what was typed in the address bar into an address: a search shortcut's search (`w cats`),
 * else as `resolveAddress` does.
 * @param input What was typed.
 * @param searchUrl The search page, with `%s` where the words go.
 * @param shortcuts The search shortcuts.
 * @returns Returns the address to load. Never anything but `http:` or `https:`.
 */
export function resolveInput(input: string, searchUrl: string, shortcuts: ReadonlyArray<SearchShortcut>): string {
  const match: SearchShortcutMatch | undefined = matchSearchShortcut(input, shortcuts);
  return match === undefined ? resolveAddress(input, searchUrl) : resolveAddress(match.url, searchUrl);
}
