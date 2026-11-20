import { PageMenuCommand } from './page-menu-command';

/**
 * The menu id of one spelling suggestion. The index, not the word, goes in the id, so the word put
 * into the page is always one the spell checker offered.
 * @param index The suggestion's place in the spell checker's list.
 * @returns Returns the id.
 */
export function spellingSuggestionId(index: number): string {
  return `${PageMenuCommand.ReplaceMisspelling}:${String(index)}`;
}
