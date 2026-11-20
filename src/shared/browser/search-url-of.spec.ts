import { describe, expect, it } from 'vitest';

import { defaultSearchSettings } from './default-search-settings';
import { SearchEngine } from './search-engine';
import { searchSettingsSchema } from './search-settings-schema';
import { searchUrlOf } from './search-url-of';

describe('searchUrlOf', (): void => {
  it('uses DuckDuckGo until the user chooses', (): void => {
    expect(searchUrlOf(defaultSearchSettings)).toBe('https://duckduckgo.com/?q=%s');
  });

  it('uses the chosen engine', (): void => {
    expect(searchUrlOf({ ...defaultSearchSettings, engine: SearchEngine.Google })).toBe(
      'https://www.google.com/search?q=%s',
    );
    expect(searchUrlOf({ ...defaultSearchSettings, engine: SearchEngine.Startpage })).toContain('startpage.com');
  });

  it('uses a custom page with %s, and DuckDuckGo when the custom page has none', (): void => {
    expect(
      searchUrlOf({ ...defaultSearchSettings, engine: SearchEngine.Custom, customUrl: ' https://find.example/?q=%s ' }),
    ).toBe('https://find.example/?q=%s');
    expect(
      searchUrlOf({ ...defaultSearchSettings, engine: SearchEngine.Custom, customUrl: 'https://find.example/' }),
    ).toBe('https://duckduckgo.com/?q=%s');
  });
});

describe('searchSettingsSchema', (): void => {
  it('refuses a custom engine without a web address holding %s', (): void => {
    expect(
      searchSettingsSchema.safeParse({ ...defaultSearchSettings, engine: SearchEngine.Custom, customUrl: 'find %s' })
        .success,
    ).toBe(false);
    expect(
      searchSettingsSchema.safeParse({
        ...defaultSearchSettings,
        engine: SearchEngine.Custom,
        customUrl: 'https://find.example/?q=%s',
      }).success,
    ).toBe(true);
    expect(searchSettingsSchema.safeParse({ ...defaultSearchSettings, engine: 'altavista' }).success).toBe(false);
  });
});
