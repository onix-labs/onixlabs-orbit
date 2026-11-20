import type { DockPageNotification } from '../../dock/dock-page-notification';
import { dockPageNotificationSchema } from '../../dock/dock-page-notification-schema';
import { PageChannel } from '../page-channel';
import type { PageMessageContract } from '../page-message-contract';

/**
 * From a docked app's page: the site wants to show a notification.
 */
export const dockPageNotificationContract: PageMessageContract<DockPageNotification> = {
  channel: PageChannel.DockPageNotification,
  payload: dockPageNotificationSchema,
};
