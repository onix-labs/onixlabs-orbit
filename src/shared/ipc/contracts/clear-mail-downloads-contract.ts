import * as z from 'zod';

import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Lets go of all downloaded message text.
 */
export const clearMailDownloadsContract: InvokeContract<EmptyRequest, boolean> = {
  channel: IpcChannel.MailClearDownloads,
  request: emptyRequestSchema,
  response: z.boolean(),
};
