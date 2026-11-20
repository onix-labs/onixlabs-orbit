import type { BrowserState } from '@shared/browser/browser-state';
import type { NavigateRequest } from '@shared/browser/navigate-request';
import type { NewTabRequest } from '@shared/browser/new-tab-request';
import type { PageBounds } from '@shared/browser/page-bounds';
import type { TabCommandRequest } from '@shared/browser/tab-command-request';
import type { TabRequest } from '@shared/browser/tab-request';
import { activateTabContract } from '@shared/ipc/contracts/activate-tab-contract';
import { closeTabContract } from '@shared/ipc/contracts/close-tab-contract';
import { getBrowserStateContract } from '@shared/ipc/contracts/get-browser-state-contract';
import { navigateContract } from '@shared/ipc/contracts/navigate-contract';
import { newTabContract } from '@shared/ipc/contracts/new-tab-contract';
import { runTabCommandContract } from '@shared/ipc/contracts/run-tab-command-contract';
import { setPageBoundsContract } from '@shared/ipc/contracts/set-page-bounds-contract';

import type { BrowserWindows } from '../../browser/browser-windows';
import type { IpcInvocation } from '../ipc-invocation';
import type { IpcRegistry } from '../ipc-registry';

/**
 * Answers the browser requests, each for the window that sent it.
 */
export class BrowserHandlers {
  public constructor(private readonly windows: BrowserWindows) {}

  public register(registry: IpcRegistry): void {
    registry.handle(
      getBrowserStateContract,
      async (_request: undefined, sender: IpcInvocation): Promise<BrowserState> =>
        Promise.resolve(this.windows.forSender(sender.senderId).ensureTab()),
    );
    registry.handle(newTabContract, async (request: NewTabRequest, sender: IpcInvocation): Promise<BrowserState> =>
      Promise.resolve(this.windows.forSender(sender.senderId).newTab(request.input)),
    );
    registry.handle(closeTabContract, async (request: TabRequest, sender: IpcInvocation): Promise<BrowserState> =>
      Promise.resolve(this.windows.forSender(sender.senderId).close(request.tabId)),
    );
    registry.handle(activateTabContract, async (request: TabRequest, sender: IpcInvocation): Promise<BrowserState> =>
      Promise.resolve(this.windows.forSender(sender.senderId).activate(request.tabId)),
    );
    registry.handle(navigateContract, async (request: NavigateRequest, sender: IpcInvocation): Promise<BrowserState> =>
      Promise.resolve(this.windows.forSender(sender.senderId).navigate(request.tabId, request.input)),
    );
    registry.handle(
      runTabCommandContract,
      async (request: TabCommandRequest, sender: IpcInvocation): Promise<BrowserState> =>
        Promise.resolve(this.windows.forSender(sender.senderId).run(request.tabId, request.command)),
    );
    registry.handle(setPageBoundsContract, async (bounds: PageBounds, sender: IpcInvocation): Promise<BrowserState> =>
      Promise.resolve(this.windows.forSender(sender.senderId).setBounds(bounds)),
    );
  }
}
