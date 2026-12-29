import * as z from 'zod';

import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Lists the sites the user turned ad and tracker blocking off for, by host.
 */
export const listBlockingExceptionsContract: InvokeContract<EmptyRequest, ReadonlyArray<string>> = {
  channel: IpcChannel.BrowserListBlockingExceptions,
  request: emptyRequestSchema,
  response: z.array(z.string().max(253)).max(10_000),
};
