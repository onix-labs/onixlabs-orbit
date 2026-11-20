import { SearchEngine } from './search-engine';
import type { SearchSettings } from './search-settings';

/**
 * How the browser searches until the user chooses: DuckDuckGo, with suggestions.
 */
export const defaultSearchSettings: SearchSettings = {
  engine: SearchEngine.DuckDuckGo,
  customUrl: '',
  suggestionsEnabled: true,
};
