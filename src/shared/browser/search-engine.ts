/**
 * The search engines the address bar can search with, or the user's own.
 */
export enum SearchEngine {
  DuckDuckGo = 'duckduckgo',
  Google = 'google',
  Bing = 'bing',
  Brave = 'brave',
  Ecosia = 'ecosia',
  Startpage = 'startpage',
  /** The user's own search page, with `%s` where the words go. */
  Custom = 'custom',
}
