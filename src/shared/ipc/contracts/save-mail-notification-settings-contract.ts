import * as z from 'zod';

import type { MailNotificationSettings } from '../../mail/mail-notification-settings';
import { mailNotificationSettingsSchema } from '../../mail/mail-notification-settings-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Keeps how Orbit tells the user about new mail.
 */
export const saveMailNotificationSettingsContract: InvokeContract<MailNotificationSettings, boolean> = {
  channel: IpcChannel.MailSaveNotificationSettings,
  request: mailNotificationSettingsSchema,
  response: z.boolean(),
};
