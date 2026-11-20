import type { AddDockAppRequest } from '@shared/dock/add-dock-app-request';
import type { DockAppCommandRequest } from '@shared/dock/dock-app-command-request';
import type { DockAppRequest } from '@shared/dock/dock-app-request';
import type { DockAppState } from '@shared/dock/dock-app-state';
import type { DockPageBoundsRequest } from '@shared/dock/dock-page-bounds-request';
import type { DockState } from '@shared/dock/dock-state';
import type { MoveDockAppRequest } from '@shared/dock/move-dock-app-request';
import type { UpdateDockAppRequest } from '@shared/dock/update-dock-app-request';
import { addDockAppContract } from '@shared/ipc/contracts/add-dock-app-contract';
import { getDockStateContract } from '@shared/ipc/contracts/get-dock-state-contract';
import { moveDockAppContract } from '@shared/ipc/contracts/move-dock-app-contract';
import { removeDockAppContract } from '@shared/ipc/contracts/remove-dock-app-contract';
import { runDockAppCommandContract } from '@shared/ipc/contracts/run-dock-app-command-contract';
import { setDockPageBoundsContract } from '@shared/ipc/contracts/set-dock-page-bounds-contract';
import { signOutDockAppContract } from '@shared/ipc/contracts/sign-out-dock-app-contract';
import { updateDockAppContract } from '@shared/ipc/contracts/update-dock-app-contract';

import type { IpcInvocation } from '../ipc/ipc-invocation';
import type { IpcRegistry } from '../ipc/ipc-registry';
import type { DockManager } from './dock-manager';

/**
 * Answers the dock's requests from Orbit's windows. A window is known by its sender id.
 */
export class DockHandlers {
  public constructor(private readonly dock: DockManager) {}

  public register(registry: IpcRegistry): void {
    registry.handle(getDockStateContract, async (): Promise<DockState> => Promise.resolve(this.dock.state));
    registry.handle(addDockAppContract, async (request: AddDockAppRequest): Promise<DockAppState> =>
      this.dock.add(request),
    );
    registry.handle(updateDockAppContract, async (request: UpdateDockAppRequest): Promise<DockState> =>
      this.dock.update(request),
    );
    registry.handle(moveDockAppContract, async (request: MoveDockAppRequest): Promise<DockState> =>
      this.dock.move(request),
    );
    registry.handle(signOutDockAppContract, async (request: DockAppRequest): Promise<DockState> =>
      this.dock.signOut(request.appId),
    );
    registry.handle(removeDockAppContract, async (request: DockAppRequest): Promise<DockState> =>
      this.dock.remove(request.appId),
    );
    registry.handle(runDockAppCommandContract, async (request: DockAppCommandRequest): Promise<DockState> =>
      Promise.resolve(this.dock.run(request.appId, request.command)),
    );
    registry.handle(
      setDockPageBoundsContract,
      async (request: DockPageBoundsRequest, sender: IpcInvocation): Promise<DockState> =>
        Promise.resolve(this.dock.place(sender.senderId, request.appId, request.bounds)),
    );
  }
}
