import { checkForUpdatesContract } from '@shared/ipc/contracts/check-for-updates-contract';
import { getUpdateStatusContract } from '@shared/ipc/contracts/get-update-status-contract';
import { restartToUpdateContract } from '@shared/ipc/contracts/restart-to-update-contract';
import { updatesChangedContract } from '@shared/ipc/contracts/updates-changed-contract';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';
import type { UpdatesApi } from '@shared/ipc/updates-api';
import type { UpdateStatus } from '@shared/updates/update-status';
import type { UpdateStatusListener } from '@shared/updates/update-status-listener';

import { createInvoker } from './create-invoker';
import { createSubscriber } from './create-subscriber';
import type { Invoker } from './invoker';
import type { IpcRendererPort } from './ipc-renderer-port';
import type { Subscriber } from './subscriber';

/**
 * Builds the updates part of `window.orbit`.
 * @param port The channel to the main process.
 * @returns Returns the API.
 */
export function createUpdatesApi(port: IpcRendererPort): UpdatesApi {
  const getStatus: Invoker<undefined, UpdateStatus> = createInvoker(port, getUpdateStatusContract);
  const check: Invoker<undefined, UpdateStatus> = createInvoker(port, checkForUpdatesContract);
  const restart: Invoker<undefined, boolean> = createInvoker(port, restartToUpdateContract);
  const onChanged: Subscriber<UpdateStatus> = createSubscriber(port, updatesChangedContract);
  return {
    getStatus: async (): Promise<UpdateStatus> => getStatus(undefined),
    check: async (): Promise<UpdateStatus> => check(undefined),
    restart: async (): Promise<boolean> => restart(undefined),
    onChanged: (listener: UpdateStatusListener): Unsubscribe => onChanged(listener),
  };
}
