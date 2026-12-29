import * as z from 'zod';

import type { StorageLimitRequest } from '../../mail/storage-limit-request';
import { storageLimitRequestSchema } from '../../mail/storage-limit-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Sets the limit on downloaded mail.
 */
export const setMailStorageLimitContract: InvokeContract<StorageLimitRequest, boolean> = {
  channel: IpcChannel.MailSetStorageLimit,
  request: storageLimitRequestSchema,
  response: z.boolean(),
};
