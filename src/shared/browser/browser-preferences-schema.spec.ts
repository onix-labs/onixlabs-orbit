import { describe, expect, it } from 'vitest';

import { browserPreferencesSchema } from './browser-preferences-schema';
import { defaultBrowserPreferences } from './default-browser-preferences';

describe('browserPreferencesSchema', (): void => {
  it('takes the defaults', (): void => {
    expect(browserPreferencesSchema.safeParse(defaultBrowserPreferences).success).toBe(true);
  });

  it('refuses a search shortcut that isn’t a web search page', (): void => {
    for (const url of ['javascript:alert(%s)', 'file:///%s', 'https://example.com/no-words', 'data:text/html,%s']) {
      const shortcuts: unknown = [{ keyword: 'x', name: 'X', url }];
      expect(
        browserPreferencesSchema.safeParse({ ...defaultBrowserPreferences, searchShortcuts: shortcuts }).success,
      ).toBe(false);
    }
  });

  it('refuses two shortcuts with one word, and words that aren’t short and plain', (): void => {
    const twice: unknown = [
      { keyword: 'w', name: 'A', url: 'https://a.example/?q=%s' },
      { keyword: 'w', name: 'B', url: 'https://b.example/?q=%s' },
    ];
    expect(browserPreferencesSchema.safeParse({ ...defaultBrowserPreferences, searchShortcuts: twice }).success).toBe(
      false,
    );
    for (const keyword of ['', 'W', 'has space', 'a'.repeat(16), 'ü']) {
      const shortcuts: unknown = [{ keyword, name: 'A', url: 'https://a.example/?q=%s' }];
      expect(
        browserPreferencesSchema.safeParse({ ...defaultBrowserPreferences, searchShortcuts: shortcuts }).success,
      ).toBe(false);
    }
  });
});
