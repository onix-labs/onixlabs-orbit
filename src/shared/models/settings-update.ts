import type { ColorScheme } from './color-scheme';
import type { NewTabShows } from './new-tab-shows';

/**
 * A change to some settings. Settings left out keep their current value.
 */
export interface SettingsUpdate {
  readonly colorScheme?: ColorScheme | undefined;
  readonly homePage?: string | undefined;
  readonly newTabShows?: NewTabShows | undefined;
  readonly isSideStripShown?: boolean | undefined;
  readonly pagesFollowTheme?: boolean | undefined;
}
