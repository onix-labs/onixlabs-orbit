import type { FlagMessageRequest } from '../../mail/flag-message-request';
import { flagMessageRequestSchema } from '../../mail/flag-message-request-schema';
import { doneSchema } from '../done-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Flags or unflags a message.
 */
export const flagMailMessageContract: InvokeContract<FlagMessageRequest, boolean> = {
  channel: IpcChannel.MailFlag,
  request: flagMessageRequestSchema,
  response: doneSchema,
};
