import { SearchEngine } from './search-engine';

/**
 * What each search engine is called in Settings.
 */
export const searchEngineNames: Readonly<Record<SearchEngine, string>> = {
  [SearchEngine.DuckDuckGo]: 'DuckDuckGo',
  [SearchEngine.Google]: 'Google',
  [SearchEngine.Bing]: 'Bing',
  [SearchEngine.Brave]: 'Brave Search',
  [SearchEngine.Ecosia]: 'Ecosia',
  [SearchEngine.Startpage]: 'Startpage',
  [SearchEngine.Custom]: 'Custom…',
};
