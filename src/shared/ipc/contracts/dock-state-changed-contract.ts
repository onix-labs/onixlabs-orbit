import type { DockState } from '../../dock/dock-state';
import { dockStateSchema } from '../../dock/dock-state-schema';
import type { EventContract } from '../event-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Tells every window that the dock changed: an app was added, a title or a count arrived.
 */
export const dockStateChangedContract: EventContract<DockState> = {
  channel: IpcChannel.DockStateChanged,
  payload: dockStateSchema,
};
