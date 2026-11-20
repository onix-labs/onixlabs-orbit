import { describe, expect, it } from 'vitest';

import { parseOpenSearchSuggestions } from './parse-open-search-suggestions';

describe('parseOpenSearchSuggestions', (): void => {
  it('reads the phrases', (): void => {
    expect(parseOpenSearchSuggestions(['orb', ['orbit', 'orbital', '']])).toEqual(['orbit', 'orbital']);
  });

  it('reads anything else as nothing', (): void => {
    expect(parseOpenSearchSuggestions({ q: 'orb' })).toEqual([]);
    expect(parseOpenSearchSuggestions(['orb', 'orbit'])).toEqual([]);
    expect(parseOpenSearchSuggestions(['orb', [1, null]])).toEqual([]);
  });
});
