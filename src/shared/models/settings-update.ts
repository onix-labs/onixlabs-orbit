import type { ColorScheme } from './color-scheme';
import type { NewTabShows } from './new-tab-shows';
import type { OptionalPart } from './optional-part';

/**
 * A change to some settings. Settings left out keep their current value.
 */
export interface SettingsUpdate {
  readonly colorScheme?: ColorScheme | undefined;
  readonly homePage?: string | undefined;
  readonly newTabShows?: NewTabShows | undefined;
  readonly isSideStripShown?: boolean | undefined;
  readonly isAssistantPanelShown?: boolean | undefined;
  readonly assistantPanelWidth?: number | undefined;
  readonly hiddenParts?: ReadonlyArray<OptionalPart> | undefined;
  readonly pagesFollowTheme?: boolean | undefined;
  readonly keepsRunningInMenuBar?: boolean | undefined;
  readonly opensAtLogin?: boolean | undefined;
  readonly updatesAutomatically?: boolean | undefined;
  readonly isSetupDone?: boolean | undefined;
}
