import type { UpdateStatus } from '../../updates/update-status';
import { updateStatusSchema } from '../../updates/update-status-schema';
import type { EventContract } from '../event-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Tells every window how Orbit's own updates stand, each time that changes.
 */
export const updatesChangedContract: EventContract<UpdateStatus> = {
  channel: IpcChannel.UpdatesChanged,
  payload: updateStatusSchema,
};
