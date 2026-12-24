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
  /** Whether the assistant's panel shows beside the part being used, from View › Show Assistant Panel. */
  readonly isAssistantPanelShown: boolean;
  /** How wide the assistant's panel is, in CSS pixels (see `AssistantPanelWidths`). */
  readonly assistantPanelWidth: number;
  /** The parts hidden from the side strip, from Settings › Appearance. */
  readonly hiddenParts: ReadonlyArray<OptionalPart>;
  /**
   * Whether web pages see Orbit's colour scheme (`prefers-color-scheme`) rather than the system's.
   * Orbit's own pages follow its scheme either way.
   */
  readonly pagesFollowTheme: boolean;
  /**
   * Whether Orbit keeps running in the menu bar (the system tray elsewhere) once its last window
   * closes, so reminders and new mail still notify. Quitting from the menu always stops it.
   */
  readonly keepsRunningInMenuBar: boolean;
  /** Whether Orbit starts when the user logs in to the computer. */
  readonly opensAtLogin: boolean;
  /** Whether Orbit looks for newer versions of itself and downloads them; asking for one always works. */
  readonly updatesAutomatically: boolean;
  /** Whether the setup wizard has been finished or skipped; until then Orbit opens on it. */
  readonly isSetupDone: boolean;
}
