import type { MailChange } from '../../mail/mail-change';
import { mailChangeSchema } from '../../mail/mail-change-schema';
import type { EventContract } from '../event-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Tells every window that mail changed, with the unread count for the side strip.
 */
export const mailChangedContract: EventContract<MailChange> = {
  channel: IpcChannel.MailChanged,
  payload: mailChangeSchema,
};
