import type { MailMessageId } from '../../mail/mail-message-id';
import { mailMessageIdSchema } from '../../mail/mail-message-id-schema';
import type { MoveMessageRequest } from '../../mail/move-message-request';
import { moveMessageRequestSchema } from '../../mail/move-message-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Moves a message to another folder. Answers its id afterwards.
 */
export const moveMailMessageContract: InvokeContract<MoveMessageRequest, MailMessageId> = {
  channel: IpcChannel.MailMove,
  request: moveMessageRequestSchema,
  response: mailMessageIdSchema,
};
