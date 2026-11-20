import { dockNotificationIdSchema } from '../../dock/dock-notification-id-schema';
import { PageChannel } from '../page-channel';
import type { PageMessageContract } from '../page-message-contract';

/**
 * To a docked app's page: the user clicked one of its notifications, by the page's own id for it.
 */
export const dockPageNotificationClickedContract: PageMessageContract<string> = {
  channel: PageChannel.DockPageNotificationClicked,
  payload: dockNotificationIdSchema,
};
