import type { SenderRequest } from '../../mail/sender-request';
import { senderRequestSchema } from '../../mail/sender-request-schema';
import { doneSchema } from '../done-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Lets pictures from a sender load in every message they send.
 */
export const allowSenderImagesContract: InvokeContract<SenderRequest, boolean> = {
  channel: IpcChannel.MailAllowSenderImages,
  request: senderRequestSchema,
  response: doneSchema,
};
