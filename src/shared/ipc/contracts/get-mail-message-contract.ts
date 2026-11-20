import type { MailMessage } from '../../mail/mail-message';
import { mailMessageSchema } from '../../mail/mail-message-schema';
import type { MessageRef } from '../../mail/message-ref';
import { messageRefSchema } from '../../mail/message-ref-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Reads a whole message, fetching its body when Orbit does not have it yet.
 */
export const getMailMessageContract: InvokeContract<MessageRef, MailMessage> = {
  channel: IpcChannel.MailGetMessage,
  request: messageRefSchema,
  response: mailMessageSchema,
};
