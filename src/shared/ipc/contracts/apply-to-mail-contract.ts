import type { BulkMailRequest } from '../../mail/bulk-mail-request';
import { bulkMailRequestSchema } from '../../mail/bulk-mail-request-schema';
import type { BulkMailResult } from '../../mail/bulk-mail-result';
import { bulkMailResultSchema } from '../../mail/bulk-mail-result-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Does one thing to many messages of an account: archives, deletes, moves, marks or flags them.
 */
export const applyToMailContract: InvokeContract<BulkMailRequest, BulkMailResult> = {
  channel: IpcChannel.MailApplyToMany,
  request: bulkMailRequestSchema,
  response: bulkMailResultSchema,
};
