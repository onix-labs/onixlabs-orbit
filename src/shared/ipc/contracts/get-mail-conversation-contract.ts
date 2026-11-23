import type { MailMessageSummary } from '../../mail/mail-message-summary';
import { mailMessageSummariesSchema } from '../../mail/mail-message-summaries-schema';
import type { MessageRef } from '../../mail/message-ref';
import { messageRefSchema } from '../../mail/message-ref-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * The whole conversation a message is part of, oldest first, the user's own replies among them.
 */
export const getMailConversationContract: InvokeContract<MessageRef, ReadonlyArray<MailMessageSummary>> = {
  channel: IpcChannel.MailGetConversation,
  request: messageRefSchema,
  response: mailMessageSummariesSchema,
};
