import { SearchEngine } from './search-engine';

/**
 * Where each search engine answers suggestions in the OpenSearch format, with `%s` where the words
 * go; from Neo. Startpage publishes none, and a custom engine's is unknown, so those two get no
 * suggestions from the network (bookmarks and history are still suggested).
 */
export const suggestionEndpoints: Readonly<Record<SearchEngine, string | undefined>> = {
  [SearchEngine.DuckDuckGo]: 'https://duckduckgo.com/ac/?type=list&q=%s',
  [SearchEngine.Google]: 'https://suggestqueries.google.com/complete/search?client=firefox&q=%s',
  [SearchEngine.Bing]: 'https://api.bing.com/osjson.aspx?query=%s',
  [SearchEngine.Brave]: 'https://search.brave.com/api/suggest?q=%s',
  [SearchEngine.Ecosia]: 'https://ac.ecosia.org/autocomplete?type=list&q=%s',
  [SearchEngine.Startpage]: undefined,
  [SearchEngine.Custom]: undefined,
};
