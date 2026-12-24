import { AssistantPanelWidths } from './assistant-panel-widths';
import { ColorScheme } from './color-scheme';
import { NewTabShows } from './new-tab-shows';
import type { OrbitSettings } from './orbit-settings';

/**
 * The settings a new install starts with, and the fallback for any value that is missing or invalid.
 */
export const defaultSettings: OrbitSettings = {
  colorScheme: ColorScheme.System,
  homePage: 'https://duckduckgo.com/',
  newTabShows: NewTabShows.NewTabPage,
  isSideStripShown: true,
  isAssistantPanelShown: false,
  assistantPanelWidth: AssistantPanelWidths.Default,
  hiddenParts: [],
  pagesFollowTheme: true,
  keepsRunningInMenuBar: true,
  opensAtLogin: false,
  updatesAutomatically: true,
  // An Orbit with no record of the setup wizard was in use before there was one, so it isn't shown;
  // a first start records `false` itself (see `Application`).
  isSetupDone: true,
};
