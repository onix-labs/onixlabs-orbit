import type { SearchShortcut } from './search-shortcut';

/**
 * The search shortcuts Orbit starts with; the user can change them in Settings › Browser.
 */
export const defaultSearchShortcuts: ReadonlyArray<SearchShortcut> = [
  { keyword: 'w', name: 'Wikipedia', url: 'https://en.wikipedia.org/w/index.php?search=%s' },
  { keyword: 'yt', name: 'YouTube', url: 'https://www.youtube.com/results?search_query=%s' },
  { keyword: 'gh', name: 'GitHub', url: 'https://github.com/search?q=%s' },
  { keyword: 'maps', name: 'OpenStreetMap', url: 'https://www.openstreetmap.org/search?query=%s' },
];
