import type { AddDockAppRequest } from '@shared/dock/add-dock-app-request';
import type { DockAppCommandRequest } from '@shared/dock/dock-app-command-request';
import type { DockAppMenuCommand } from '@shared/dock/dock-app-menu-command';
import type { DockAppRequest } from '@shared/dock/dock-app-request';
import type { DockAppRequestedListener } from '@shared/dock/dock-app-requested-listener';
import type { DockAppState } from '@shared/dock/dock-app-state';
import type { DockIconOptions } from '@shared/dock/dock-icon-options';
import type { DockPageBoundsRequest } from '@shared/dock/dock-page-bounds-request';
import type { DockState } from '@shared/dock/dock-state';
import type { DockStateListener } from '@shared/dock/dock-state-listener';
import type { MoveDockAppRequest } from '@shared/dock/move-dock-app-request';
import type { UpdateDockAppRequest } from '@shared/dock/update-dock-app-request';
import { addDockAppContract } from '@shared/ipc/contracts/add-dock-app-contract';
import { dockAppRequestedContract } from '@shared/ipc/contracts/dock-app-requested-contract';
import { dockStateChangedContract } from '@shared/ipc/contracts/dock-state-changed-contract';
import { getDockIconOptionsContract } from '@shared/ipc/contracts/get-dock-icon-options-contract';
import { getDockStateContract } from '@shared/ipc/contracts/get-dock-state-contract';
import { moveDockAppContract } from '@shared/ipc/contracts/move-dock-app-contract';
import { removeDockAppContract } from '@shared/ipc/contracts/remove-dock-app-contract';
import { runDockAppCommandContract } from '@shared/ipc/contracts/run-dock-app-command-contract';
import { setDockPageBoundsContract } from '@shared/ipc/contracts/set-dock-page-bounds-contract';
import { showDockAppMenuContract } from '@shared/ipc/contracts/show-dock-app-menu-contract';
import { signOutDockAppContract } from '@shared/ipc/contracts/sign-out-dock-app-contract';
import { updateDockAppContract } from '@shared/ipc/contracts/update-dock-app-contract';
import type { DockApi } from '@shared/ipc/dock-api';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';

import { createInvoker } from './create-invoker';
import { createSubscriber } from './create-subscriber';
import type { Invoker } from './invoker';
import type { IpcRendererPort } from './ipc-renderer-port';
import type { Subscriber } from './subscriber';

/**
 * Builds the dock part of `window.orbit`.
 * @param port The channel to the main process.
 * @returns Returns the API.
 */
export function createDockApi(port: IpcRendererPort): DockApi {
  const getState: Invoker<undefined, DockState> = createInvoker(port, getDockStateContract);
  const addApp: Invoker<AddDockAppRequest, DockAppState> = createInvoker(port, addDockAppContract);
  const updateApp: Invoker<UpdateDockAppRequest, DockState> = createInvoker(port, updateDockAppContract);
  const moveApp: Invoker<MoveDockAppRequest, DockState> = createInvoker(port, moveDockAppContract);
  const signOutApp: Invoker<DockAppRequest, DockState> = createInvoker(port, signOutDockAppContract);
  const removeApp: Invoker<DockAppRequest, DockState> = createInvoker(port, removeDockAppContract);
  const runCommand: Invoker<DockAppCommandRequest, DockState> = createInvoker(port, runDockAppCommandContract);
  const setPageBounds: Invoker<DockPageBoundsRequest, DockState> = createInvoker(port, setDockPageBoundsContract);
  const showAppMenu: Invoker<DockAppRequest, DockAppMenuCommand | undefined> = createInvoker(
    port,
    showDockAppMenuContract,
  );
  const getIconOptions: Invoker<DockAppRequest, DockIconOptions> = createInvoker(port, getDockIconOptionsContract);
  const onStateChanged: Subscriber<DockState> = createSubscriber(port, dockStateChangedContract);
  const onAppRequested: Subscriber<DockAppRequest> = createSubscriber(port, dockAppRequestedContract);
  return {
    getState: async (): Promise<DockState> => getState(undefined),
    addApp: async (request: AddDockAppRequest): Promise<DockAppState> => addApp(request),
    updateApp: async (request: UpdateDockAppRequest): Promise<DockState> => updateApp(request),
    moveApp: async (request: MoveDockAppRequest): Promise<DockState> => moveApp(request),
    signOutApp: async (request: DockAppRequest): Promise<DockState> => signOutApp(request),
    removeApp: async (request: DockAppRequest): Promise<DockState> => removeApp(request),
    runCommand: async (request: DockAppCommandRequest): Promise<DockState> => runCommand(request),
    setPageBounds: async (request: DockPageBoundsRequest): Promise<DockState> => setPageBounds(request),
    showAppMenu: async (request: DockAppRequest): Promise<DockAppMenuCommand | undefined> => showAppMenu(request),
    getIconOptions: async (request: DockAppRequest): Promise<DockIconOptions> => getIconOptions(request),
    onStateChanged: (listener: DockStateListener): Unsubscribe => onStateChanged(listener),
    onAppRequested: (listener: DockAppRequestedListener): Unsubscribe => onAppRequested(listener),
  };
}
