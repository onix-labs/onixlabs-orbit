import type { MarkReadRequest } from '../../mail/mark-read-request';
import { markReadRequestSchema } from '../../mail/mark-read-request-schema';
import { doneSchema } from '../done-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Marks a message read or unread.
 */
export const markMailReadContract: InvokeContract<MarkReadRequest, boolean> = {
  channel: IpcChannel.MailMarkRead,
  request: markReadRequestSchema,
  response: doneSchema,
};
