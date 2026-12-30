import type { DockTabCandidate } from '../../services/dock-tab-candidate';

/**
 * What the add dialog is opened with.
 */
export interface DockAddDialogData {
  /** The browser tab offered first, when it shows a web page. */
  readonly tab: DockTabCandidate | undefined;
}
