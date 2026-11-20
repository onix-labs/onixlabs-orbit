import { SearchEngine } from './search-engine';

/**
 * Each search engine's results page, with `%s` where the words go. The custom engine's is the
 * user's own, so it has none here.
 */
export const searchEngineUrls: Readonly<Record<Exclude<SearchEngine, SearchEngine.Custom>, string>> = {
  [SearchEngine.DuckDuckGo]: 'https://duckduckgo.com/?q=%s',
  [SearchEngine.Google]: 'https://www.google.com/search?q=%s',
  [SearchEngine.Bing]: 'https://www.bing.com/search?q=%s',
  [SearchEngine.Brave]: 'https://search.brave.com/search?q=%s',
  [SearchEngine.Ecosia]: 'https://www.ecosia.org/search?q=%s',
  [SearchEngine.Startpage]: 'https://www.startpage.com/do/search?q=%s',
};
