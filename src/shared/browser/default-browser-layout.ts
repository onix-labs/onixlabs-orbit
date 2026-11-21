import type { BrowserLayout } from './browser-layout';
import { SidePanelWidths } from './side-panel-widths';

/**
 * The side panel's layout until the user changes it: its default width, both sections open.
 */
export const defaultBrowserLayout: BrowserLayout = {
  sidePanelWidth: SidePanelWidths.Default,
  showsTabs: true,
  showsBookmarks: true,
};
