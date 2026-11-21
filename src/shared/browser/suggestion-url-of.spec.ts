import { describe, expect, it } from 'vitest';

import { SearchEngine } from './search-engine';
import { suggestionUrlOf } from './suggestion-url-of';

describe('suggestionUrlOf', (): void => {
  it('asks the engine in use', (): void => {
    expect(suggestionUrlOf(SearchEngine.DuckDuckGo, 'orbit app')).toBe(
      'https://duckduckgo.com/ac/?type=list&q=orbit%20app',
    );
    expect(suggestionUrlOf(SearchEngine.Google, 'a&b')).toBe(
      'https://suggestqueries.google.com/complete/search?client=firefox&q=a%26b',
    );
    expect(suggestionUrlOf(SearchEngine.Bing, 'x')).toBe('https://api.bing.com/osjson.aspx?query=x');
    expect(suggestionUrlOf(SearchEngine.Brave, 'x')).toBe('https://search.brave.com/api/suggest?q=x');
    expect(suggestionUrlOf(SearchEngine.Ecosia, 'x')).toBe('https://ac.ecosia.org/autocomplete?type=list&q=x');
  });

  it('asks nothing of an engine without suggestions, or the user’s own', (): void => {
    expect(suggestionUrlOf(SearchEngine.Startpage, 'x')).toBeUndefined();
    expect(suggestionUrlOf(SearchEngine.Custom, 'x')).toBeUndefined();
  });
});
