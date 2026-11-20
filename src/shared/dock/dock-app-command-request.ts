import type { DockAppCommand } from './dock-app-command';
import type { DockAppId } from './dock-app-id';

/**
 * A request to run a command in a docked app's page.
 */
export interface DockAppCommandRequest {
  readonly appId: DockAppId;
  readonly command: DockAppCommand;
}
