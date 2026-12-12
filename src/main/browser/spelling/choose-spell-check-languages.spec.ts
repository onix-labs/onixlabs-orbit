import { describe, expect, it } from 'vitest';

import { chooseSpellCheckLanguages } from './choose-spell-check-languages';
import { systemSpellCheckLanguages } from './system-spell-check-languages';

const available: ReadonlyArray<string> = ['de-DE', 'en-AU', 'en-GB', 'en-US', 'fr', 'pt-BR'];

describe('chooseSpellCheckLanguages', (): void => {
  it('uses the languages the user chose, of those available', (): void => {
    expect(chooseSpellCheckLanguages(['fr', 'xx', 'en-GB'], ['de-DE'], available)).toEqual(['fr', 'en-GB']);
  });

  it('falls back to the system’s when none chosen is available', (): void => {
    expect(chooseSpellCheckLanguages([], ['en-GB'], available)).toEqual(['en-GB']);
    expect(chooseSpellCheckLanguages(['xx'], ['en-GB'], available)).toEqual(['en-GB']);
  });
});

describe('systemSpellCheckLanguages', (): void => {
  it('matches each system language exactly, else by its language alone, without repeats', (): void => {
    expect(systemSpellCheckLanguages(['en-GB', 'fr-CA', 'de', 'en-IE', 'ja-JP'], available)).toEqual([
      'en-GB',
      'fr',
      'de-DE',
      'en-AU',
    ]);
  });

  it('finds nothing when the system’s languages have no checker', (): void => {
    expect(systemSpellCheckLanguages(['ja-JP'], available)).toEqual([]);
  });
});
