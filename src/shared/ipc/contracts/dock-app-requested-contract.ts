import type { DockAppRequest } from '../../dock/dock-app-request';
import { dockAppRequestSchema } from '../../dock/dock-app-request-schema';
import type { EventContract } from '../event-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Asks one window to show a docked app, as when the user clicks one of its notifications.
 */
export const dockAppRequestedContract: EventContract<DockAppRequest> = {
  channel: IpcChannel.DockAppRequested,
  payload: dockAppRequestSchema,
};
