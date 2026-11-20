import { orbitSettingsSchema } from '../../models/orbit-settings-schema';
import type { OrbitSettings } from '../../models/orbit-settings';
import type { EventContract } from '../event-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Tells every window that the settings changed, so all of them follow a change made in one.
 */
export const settingsChangedContract: EventContract<OrbitSettings> = {
  channel: IpcChannel.SettingsChanged,
  payload: orbitSettingsSchema,
};
