import type { ColorScheme } from './color-scheme';

/**
 * Every app-wide setting. New settings are added here with a default in `defaultSettings`.
 */
export interface OrbitSettings {
  readonly colorScheme: ColorScheme;
  readonly homePage: string;
}
