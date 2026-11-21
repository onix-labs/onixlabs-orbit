import type { ColorScheme } from './color-scheme';
import type { NewTabShows } from './new-tab-shows';
import type { OptionalPart } from './optional-part';

/**
 * Every app-wide setting. New settings are added here with a default in `defaultSettings`.
 */
export interface OrbitSettings {
  readonly colorScheme: ColorScheme;
  readonly homePage: string;
  readonly newTabShows: NewTabShows;
  /** Whether the side strip of parts and docked apps shows, from the title strip's toggle. */
  readonly isSideStripShown: boolean;
  /** The parts hidden from the side strip, from Settings › Appearance. */
  readonly hiddenParts: ReadonlyArray<OptionalPart>;
  /**
   * Whether web pages see Orbit's colour scheme (`prefers-color-scheme`) rather than the system's.
   * Orbit's own pages follow its scheme either way.
   */
  readonly pagesFollowTheme: boolean;
}
