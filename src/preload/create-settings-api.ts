import { getSettingsContract } from '@shared/ipc/contracts/get-settings-contract';
import { settingsChangedContract } from '@shared/ipc/contracts/settings-changed-contract';
import { updateSettingsContract } from '@shared/ipc/contracts/update-settings-contract';
import type { SettingsApi } from '@shared/ipc/settings-api';
import type { SettingsChangedListener } from '@shared/ipc/settings-changed-listener';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';
import type { OrbitSettings } from '@shared/models/orbit-settings';
import type { SettingsUpdate } from '@shared/models/settings-update';

import { createInvoker } from './create-invoker';
import { createSubscriber } from './create-subscriber';
import type { Invoker } from './invoker';
import type { IpcRendererPort } from './ipc-renderer-port';
import type { Subscriber } from './subscriber';

/**
 * Builds the settings part of `window.orbit`.
 * @param port The channel to the main process.
 * @returns Returns the API.
 */
export function createSettingsApi(port: IpcRendererPort): SettingsApi {
  const getSettings: Invoker<undefined, OrbitSettings> = createInvoker(port, getSettingsContract);
  const updateSettings: Invoker<SettingsUpdate, OrbitSettings> = createInvoker(port, updateSettingsContract);
  const onSettingsChanged: Subscriber<OrbitSettings> = createSubscriber(port, settingsChangedContract);
  return {
    get: async (): Promise<OrbitSettings> => getSettings(undefined),
    update: async (update: SettingsUpdate): Promise<OrbitSettings> => updateSettings(update),
    onChanged: (listener: SettingsChangedListener): Unsubscribe => onSettingsChanged(listener),
  };
}
