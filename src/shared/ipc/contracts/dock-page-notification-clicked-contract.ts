import { dockNotificationIdSchema } from '../../dock/dock-notification-id-schema';
import { IpcChannel } from '../ipc-channel';
import type { PageMessageContract } from '../page-message-contract';

/**
 * To a docked app's page: the user clicked one of its notifications, by the page's own id for it.
 */
export const dockPageNotificationClickedContract: PageMessageContract<string> = {
  channel: IpcChannel.DockPageNotificationClicked,
  payload: dockNotificationIdSchema,
};
