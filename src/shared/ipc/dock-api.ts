import type { AddDockAppRequest } from '../dock/add-dock-app-request';
import type { DockAppCommandRequest } from '../dock/dock-app-command-request';
import type { DockAppMenuCommand } from '../dock/dock-app-menu-command';
import type { DockAppRequest } from '../dock/dock-app-request';
import type { DockAppRequestedListener } from '../dock/dock-app-requested-listener';
import type { DockAppState } from '../dock/dock-app-state';
import type { DockIconOptions } from '../dock/dock-icon-options';
import type { DockPageBoundsRequest } from '../dock/dock-page-bounds-request';
import type { DockState } from '../dock/dock-state';
import type { DockStateListener } from '../dock/dock-state-listener';
import type { MoveDockAppRequest } from '../dock/move-dock-app-request';
import type { UpdateDockAppRequest } from '../dock/update-dock-app-request';
import type { Unsubscribe } from './unsubscribe';

/**
 * The app dock: websites docked as apps, shared by every window. Every change answers with the dock
 * as it now stands.
 */
export interface DockApi {
  getState(): Promise<DockState>;
  addApp(request: AddDockAppRequest): Promise<DockAppState>;
  updateApp(request: UpdateDockAppRequest): Promise<DockState>;
  moveApp(request: MoveDockAppRequest): Promise<DockState>;
  signOutApp(request: DockAppRequest): Promise<DockState>;
  removeApp(request: DockAppRequest): Promise<DockState>;
  runCommand(request: DockAppCommandRequest): Promise<DockState>;
  setPageBounds(request: DockPageBoundsRequest): Promise<DockState>;
  /** Shows an app's menu at the pointer, over the page; answers with what was chosen, for the window to do. */
  showAppMenu(request: DockAppRequest): Promise<DockAppMenuCommand | undefined>;
  /** The icons the app's site offers now (its sharp icon and its favicon), for its settings to show. */
  getIconOptions(request: DockAppRequest): Promise<DockIconOptions>;
  onStateChanged(listener: DockStateListener): Unsubscribe;
  /** The main process asks this window to show an app, as when one of its notifications is clicked. */
  onAppRequested(listener: DockAppRequestedListener): Unsubscribe;
}
