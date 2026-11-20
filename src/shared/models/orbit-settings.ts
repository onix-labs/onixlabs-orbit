import type { ColorScheme } from './color-scheme';
import type { NewTabShows } from './new-tab-shows';

/**
 * Every app-wide setting. New settings are added here with a default in `defaultSettings`.
 */
export interface OrbitSettings {
  readonly colorScheme: ColorScheme;
  readonly homePage: string;
  readonly newTabShows: NewTabShows;
  /** Whether the side strip of parts and docked apps shows, from the title strip's toggle. */
  readonly isSideStripShown: boolean;
}
