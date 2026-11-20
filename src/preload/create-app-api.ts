import { getAppInfoContract } from '@shared/ipc/contracts/get-app-info-contract';
import { openExternalContract } from '@shared/ipc/contracts/open-external-contract';
import type { AppApi } from '@shared/ipc/app-api';
import type { AppInfo } from '@shared/models/app-info';
import type { ExternalUrlRequest } from '@shared/models/external-url-request';

import { createInvoker } from './create-invoker';
import type { Invoker } from './invoker';
import type { IpcRendererPort } from './ipc-renderer-port';

/**
 * Builds the app part of `window.orbit`.
 * @param port The channel to the main process.
 * @returns Returns the API.
 */
export function createAppApi(port: IpcRendererPort): AppApi {
  const getInfo: Invoker<undefined, AppInfo> = createInvoker(port, getAppInfoContract);
  const openExternal: Invoker<ExternalUrlRequest, boolean> = createInvoker(port, openExternalContract);
  return {
    getInfo: async (): Promise<AppInfo> => getInfo(undefined),
    openExternal: async (request: ExternalUrlRequest): Promise<boolean> => openExternal(request),
  };
}
