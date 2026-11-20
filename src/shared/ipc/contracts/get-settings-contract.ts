import { orbitSettingsSchema } from '../../models/orbit-settings-schema';
import type { OrbitSettings } from '../../models/orbit-settings';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Reads every setting.
 */
export const getSettingsContract: InvokeContract<EmptyRequest, OrbitSettings> = {
  channel: IpcChannel.SettingsGet,
  request: emptyRequestSchema,
  response: orbitSettingsSchema,
};
