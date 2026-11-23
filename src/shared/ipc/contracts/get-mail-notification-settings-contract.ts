import type { MailNotificationSettings } from '../../mail/mail-notification-settings';
import { mailNotificationSettingsSchema } from '../../mail/mail-notification-settings-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * How Orbit tells the user about new mail.
 */
export const getMailNotificationSettingsContract: InvokeContract<EmptyRequest, MailNotificationSettings> = {
  channel: IpcChannel.MailGetNotificationSettings,
  request: emptyRequestSchema,
  response: mailNotificationSettingsSchema,
};
