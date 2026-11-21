import type { SearchEngine } from './search-engine';
import { suggestionEndpoints } from './suggestion-endpoints';

/**
 * The address that asks a search engine for suggestions for what was typed.
 * @param engine The engine in use.
 * @param text What was typed.
 * @returns Returns the address, or `undefined` when the engine has no suggestions to ask for.
 */
export function suggestionUrlOf(engine: SearchEngine, text: string): string | undefined {
  return suggestionEndpoints[engine]?.replace('%s', encodeURIComponent(text));
}
