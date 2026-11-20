import type { CopiedMessage } from '../../mail/copied-message';
import { copiedMessageSchema } from '../../mail/copied-message-schema';
import type { MessageRef } from '../../mail/message-ref';
import { messageRefSchema } from '../../mail/message-ref-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Makes a to-do from a message (through `todos.create-todo`): its subject, sender and a short
 * excerpt.
 */
export const createTodoFromMailContract: InvokeContract<MessageRef, CopiedMessage> = {
  channel: IpcChannel.MailCreateTodo,
  request: messageRefSchema,
  response: copiedMessageSchema,
};
