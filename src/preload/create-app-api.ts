import { copyTextContract } from '@shared/ipc/contracts/copy-text-contract';
import { getAppInfoContract } from '@shared/ipc/contracts/get-app-info-contract';
import { menuCommandContract } from '@shared/ipc/contracts/menu-command-contract';
import { openExternalContract } from '@shared/ipc/contracts/open-external-contract';
import { showLicencesContract } from '@shared/ipc/contracts/show-licences-contract';
import { showWindowMenuContract } from '@shared/ipc/contracts/show-window-menu-contract';
import type { WindowMenuRequest } from '@shared/popups/window-menu-request';
import type { AppApi } from '@shared/ipc/app-api';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';
import type { MenuCommandListener } from '@shared/menus/menu-command-listener';
import type { MenuCommandRequest } from '@shared/menus/menu-command-request';
import type { AppInfo } from '@shared/models/app-info';
import type { CopyTextRequest } from '@shared/models/copy-text-request';
import type { ExternalUrlRequest } from '@shared/models/external-url-request';

import { createInvoker } from './create-invoker';
import { createSubscriber } from './create-subscriber';
import type { Invoker } from './invoker';
import type { IpcRendererPort } from './ipc-renderer-port';
import type { Subscriber } from './subscriber';

/**
 * Builds the app part of `window.orbit`.
 * @param port The channel to the main process.
 * @returns Returns the API.
 */
export function createAppApi(port: IpcRendererPort): AppApi {
  const getInfo: Invoker<undefined, AppInfo> = createInvoker(port, getAppInfoContract);
  const openExternal: Invoker<ExternalUrlRequest, boolean> = createInvoker(port, openExternalContract);
  const onMenuCommand: Subscriber<MenuCommandRequest> = createSubscriber(port, menuCommandContract);
  const showMenu: Invoker<WindowMenuRequest, string | undefined> = createInvoker(port, showWindowMenuContract);
  const copyText: Invoker<CopyTextRequest, boolean> = createInvoker(port, copyTextContract);
  const showLicences: Invoker<undefined, boolean> = createInvoker(port, showLicencesContract);
  return {
    showMenu: async (request: WindowMenuRequest): Promise<string | undefined> => showMenu(request),
    getInfo: async (): Promise<AppInfo> => getInfo(undefined),
    openExternal: async (request: ExternalUrlRequest): Promise<boolean> => openExternal(request),
    copyText: async (request: CopyTextRequest): Promise<boolean> => copyText(request),
    showLicences: async (): Promise<boolean> => showLicences(undefined),
    onMenuCommand: (listener: MenuCommandListener): Unsubscribe => onMenuCommand(listener),
  };
}
