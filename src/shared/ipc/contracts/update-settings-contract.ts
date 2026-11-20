import { orbitSettingsSchema } from '../../models/orbit-settings-schema';
import type { OrbitSettings } from '../../models/orbit-settings';
import { settingsUpdateSchema } from '../../models/settings-update-schema';
import type { SettingsUpdate } from '../../models/settings-update';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Changes some settings and answers with all of them as they now stand.
 */
export const updateSettingsContract: InvokeContract<SettingsUpdate, OrbitSettings> = {
  channel: IpcChannel.SettingsUpdate,
  request: settingsUpdateSchema,
  response: orbitSettingsSchema,
};
