import type { MessageRef } from '../../mail/message-ref';
import { messageRefSchema } from '../../mail/message-ref-schema';
import type { EventContract } from '../event-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Asks one window to open a message in Mail, as when the user clicks a new-mail notification.
 */
export const mailOpenRequestedContract: EventContract<MessageRef> = {
  channel: IpcChannel.MailOpenRequested,
  payload: messageRefSchema,
};
