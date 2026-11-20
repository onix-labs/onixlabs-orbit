import type { DockTabCandidate } from '../../services/dock-tab-candidate';

/**
 * What the add dialog is opened with.
 */
export interface DockAddDialogData {
  /** The window's current tab, offered first when it shows a web page. */
  readonly currentTab: DockTabCandidate | undefined;
}
