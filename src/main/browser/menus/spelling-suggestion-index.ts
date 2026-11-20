import { PageMenuCommand } from './page-menu-command';

const prefix: string = `${PageMenuCommand.ReplaceMisspelling}:`;

/**
 * Reads which spelling suggestion a menu id names.
 * @param id The chosen menu id.
 * @returns Returns the suggestion's index, or `undefined` when the id is not a spelling suggestion.
 */
export function spellingSuggestionIndex(id: string): number | undefined {
  if (!id.startsWith(prefix)) {
    return undefined;
  }
  const index: number = Number(id.slice(prefix.length));
  return Number.isInteger(index) && index >= 0 ? index : undefined;
}
