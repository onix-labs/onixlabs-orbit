import type { MessageRef } from '../../mail/message-ref';
import { messageRefSchema } from '../../mail/message-ref-schema';
import { doneSchema } from '../done-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Deletes a message: to the Deleted folder, or for good from there.
 */
export const deleteMailMessageContract: InvokeContract<MessageRef, boolean> = {
  channel: IpcChannel.MailDelete,
  request: messageRefSchema,
  response: doneSchema,
};
