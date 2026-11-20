import type { ColorScheme } from './color-scheme';

/**
 * A change to some settings. Settings left out keep their current value.
 */
export interface SettingsUpdate {
  readonly colorScheme?: ColorScheme | undefined;
  readonly homePage?: string | undefined;
}
