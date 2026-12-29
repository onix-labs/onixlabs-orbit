import * as z from 'zod';

import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Lists the sites, by host, where other sites' cookies are let through while they are blocked.
 */
export const listCookieExceptionsContract: InvokeContract<EmptyRequest, ReadonlyArray<string>> = {
  channel: IpcChannel.BrowserListCookieExceptions,
  request: emptyRequestSchema,
  response: z.array(z.string().max(253)).max(10_000),
};
