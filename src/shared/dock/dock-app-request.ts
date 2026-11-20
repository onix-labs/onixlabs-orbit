import type { DockAppId } from './dock-app-id';

/**
 * A request about one docked app.
 */
export interface DockAppRequest {
  readonly appId: DockAppId;
}
