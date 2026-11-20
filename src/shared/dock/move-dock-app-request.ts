import type { DockAppId } from './dock-app-id';

/**
 * A request to move a docked app to another place in the dock.
 */
export interface MoveDockAppRequest {
  readonly appId: DockAppId;
  /** Where it goes, counted from the top of the dock as it is now. */
  readonly toIndex: number;
}
