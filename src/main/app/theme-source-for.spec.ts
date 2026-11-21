import { ColorScheme } from '@shared/models/color-scheme';
import { defaultSettings } from '@shared/models/default-settings';
import { describe, expect, it } from 'vitest';

import { ThemeSource } from './theme-source';
import { themeSourceFor } from './theme-source-for';

describe('themeSourceFor', (): void => {
  it('gives web pages Orbit’s scheme by default', (): void => {
    expect(themeSourceFor({ ...defaultSettings, colorScheme: ColorScheme.Dark })).toBe(ThemeSource.Dark);
    expect(themeSourceFor({ ...defaultSettings, colorScheme: ColorScheme.Light })).toBe(ThemeSource.Light);
    expect(themeSourceFor(defaultSettings)).toBe(ThemeSource.System);
  });

  it('leaves web pages with the system’s scheme when they should not follow Orbit’s', (): void => {
    expect(themeSourceFor({ ...defaultSettings, colorScheme: ColorScheme.Dark, pagesFollowTheme: false })).toBe(
      ThemeSource.System,
    );
  });
});
