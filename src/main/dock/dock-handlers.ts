import type { AddDockAppRequest } from '@shared/dock/add-dock-app-request';
import type { DockAppCommandRequest } from '@shared/dock/dock-app-command-request';
import { DockAppMenuCommand } from '@shared/dock/dock-app-menu-command';
import type { DockAppRequest } from '@shared/dock/dock-app-request';
import type { DockAppState } from '@shared/dock/dock-app-state';
import type { DockIconOptions } from '@shared/dock/dock-icon-options';
import type { DockPageBoundsRequest } from '@shared/dock/dock-page-bounds-request';
import type { DockState } from '@shared/dock/dock-state';
import type { MoveDockAppRequest } from '@shared/dock/move-dock-app-request';
import type { UpdateDockAppRequest } from '@shared/dock/update-dock-app-request';
import { enumMemberOf } from '@shared/models/enum-member-of';
import { addDockAppContract } from '@shared/ipc/contracts/add-dock-app-contract';
import { getDockIconOptionsContract } from '@shared/ipc/contracts/get-dock-icon-options-contract';
import { getDockStateContract } from '@shared/ipc/contracts/get-dock-state-contract';
import { moveDockAppContract } from '@shared/ipc/contracts/move-dock-app-contract';
import { removeDockAppContract } from '@shared/ipc/contracts/remove-dock-app-contract';
import { runDockAppCommandContract } from '@shared/ipc/contracts/run-dock-app-command-contract';
import { setDockPageBoundsContract } from '@shared/ipc/contracts/set-dock-page-bounds-contract';
import { showDockAppMenuContract } from '@shared/ipc/contracts/show-dock-app-menu-contract';
import { signOutDockAppContract } from '@shared/ipc/contracts/sign-out-dock-app-contract';
import { updateDockAppContract } from '@shared/ipc/contracts/update-dock-app-contract';

import type { IpcInvocation } from '../ipc/ipc-invocation';
import type { IpcRegistry } from '../ipc/ipc-registry';
import type { WindowMenus } from '../popups/window-menus';
import { buildDockAppMenu } from './build-dock-app-menu';
import type { DockManager } from './dock-manager';

/**
 * Answers the dock's requests from Orbit's windows. A window is known by its sender id.
 */
export class DockHandlers {
  public constructor(
    private readonly dock: DockManager,
    private readonly menus: WindowMenus,
  ) {}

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
    registry.handle(getDockIconOptionsContract, async (request: DockAppRequest): Promise<DockIconOptions> =>
      this.dock.iconOptions(request.appId),
    );
    registry.handle(
      showDockAppMenuContract,
      async (request: DockAppRequest, sender: IpcInvocation): Promise<DockAppMenuCommand | undefined> =>
        this.showAppMenu(request, sender),
    );
  }

  // The window carries the choice out: it opens the browser tab where the user is, and asks before
  // removing an app, as the apps page does.
  private async showAppMenu(request: DockAppRequest, sender: IpcInvocation): Promise<DockAppMenuCommand | undefined> {
    const app: DockAppState | undefined = this.dock.state.apps.find(
      (candidate: DockAppState): boolean => candidate.id === request.appId,
    );
    if (app === undefined) {
      return undefined;
    }
    const choice: string | undefined = await this.menus.showAtPointer(sender.senderId, app.name, buildDockAppMenu(app));
    return choice === undefined ? undefined : enumMemberOf(Object.values(DockAppMenuCommand), choice);
  }
}
