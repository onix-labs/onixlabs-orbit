import { getAppInfoContract } from '@shared/ipc/contracts/get-app-info-contract';
import { getSettingsContract } from '@shared/ipc/contracts/get-settings-contract';
import { openExternalContract } from '@shared/ipc/contracts/open-external-contract';
import { settingsChangedContract } from '@shared/ipc/contracts/settings-changed-contract';
import { updateSettingsContract } from '@shared/ipc/contracts/update-settings-contract';
import type { RendererApi } from '@shared/ipc/renderer-api';
import type { SettingsChangedListener } from '@shared/ipc/settings-changed-listener';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';
import type { AppInfo } from '@shared/models/app-info';
import type { ExternalUrlRequest } from '@shared/models/external-url-request';
import type { OrbitSettings } from '@shared/models/orbit-settings';
import type { SettingsUpdate } from '@shared/models/settings-update';

import { createInvoker } from './create-invoker';
import { createSubscriber } from './create-subscriber';
import type { Invoker } from './invoker';
import type { IpcRendererPort } from './ipc-renderer-port';
import type { Subscriber } from './subscriber';

/**
 * Builds the API the preload exposes as `window.orbit`: one method per contract, and nothing else.
 * @param port The channel to the main process.
 * @returns Returns the API.
 */
export function createRendererApi(port: IpcRendererPort): RendererApi {
  const getInfo: Invoker<undefined, AppInfo> = createInvoker(port, getAppInfoContract);
  const openExternal: Invoker<ExternalUrlRequest, boolean> = createInvoker(port, openExternalContract);
  const getSettings: Invoker<undefined, OrbitSettings> = createInvoker(port, getSettingsContract);
  const updateSettings: Invoker<SettingsUpdate, OrbitSettings> = createInvoker(port, updateSettingsContract);
  const onSettingsChanged: Subscriber<OrbitSettings> = createSubscriber(port, settingsChangedContract);
  return {
    app: {
      getInfo: async (): Promise<AppInfo> => getInfo(undefined),
      openExternal: async (request: ExternalUrlRequest): Promise<boolean> => openExternal(request),
    },
    settings: {
      get: async (): Promise<OrbitSettings> => getSettings(undefined),
      update: async (update: SettingsUpdate): Promise<OrbitSettings> => updateSettings(update),
      onChanged: (listener: SettingsChangedListener): Unsubscribe => onSettingsChanged(listener),
    },
  };
}
