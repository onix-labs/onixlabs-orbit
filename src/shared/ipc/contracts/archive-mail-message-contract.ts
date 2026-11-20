import type { MailMessageId } from '../../mail/mail-message-id';
import { mailMessageIdSchema } from '../../mail/mail-message-id-schema';
import type { MessageRef } from '../../mail/message-ref';
import { messageRefSchema } from '../../mail/message-ref-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Archives a message. Answers its id afterwards.
 */
export const archiveMailMessageContract: InvokeContract<MessageRef, MailMessageId> = {
  channel: IpcChannel.MailArchive,
  request: messageRefSchema,
  response: mailMessageIdSchema,
};
