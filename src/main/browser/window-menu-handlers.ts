import { showWindowMenuContract } from '@shared/ipc/contracts/show-window-menu-contract';
import type { WindowMenuRequest } from '@shared/popups/window-menu-request';

import type { IpcInvocation } from '../ipc/ipc-invocation';
import type { IpcRegistry } from '../ipc/ipc-registry';
import type { WindowMenus } from '../popups/window-menus';

/**
 * Shows the menus Orbit's windows ask for from their own elements (the side strip's menu), in the
 * window's pop-up, so they open over web pages.
 */
export class WindowMenuHandlers {
  public constructor(private readonly menus: WindowMenus) {}

  public register(registry: IpcRegistry): void {
    registry.handle(
      showWindowMenuContract,
      async (request: WindowMenuRequest, sender: IpcInvocation): Promise<string | undefined> =>
        this.menus.showFrom(sender.senderId, request),
    );
  }
}
