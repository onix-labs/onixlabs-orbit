import { isSearchTemplate } from './is-search-template';
import { SearchEngine } from './search-engine';
import { searchEngineUrls } from './search-engine-urls';
import type { SearchSettings } from './search-settings';

/**
 * The search page the settings choose, with `%s` where the words go. A custom engine without a
 * usable address falls back to DuckDuckGo, so a search always goes somewhere.
 * @param settings How the browser searches.
 * @returns Returns the search page.
 */
export function searchUrlOf(settings: SearchSettings): string {
  if (settings.engine === SearchEngine.Custom) {
    return isSearchTemplate(settings.customUrl) ? settings.customUrl.trim() : searchEngineUrls[SearchEngine.DuckDuckGo];
  }
  return searchEngineUrls[settings.engine];
}
