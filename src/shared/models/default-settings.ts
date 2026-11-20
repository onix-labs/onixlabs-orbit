import { ColorScheme } from './color-scheme';
import type { OrbitSettings } from './orbit-settings';

/**
 * The settings a new install starts with, and the fallback for any value that is missing or invalid.
 */
export const defaultSettings: OrbitSettings = {
  colorScheme: ColorScheme.System,
  homePage: 'https://duckduckgo.com/',
};
