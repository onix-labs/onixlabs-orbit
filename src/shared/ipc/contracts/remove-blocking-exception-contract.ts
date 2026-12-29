import * as z from 'zod';

import type { BlockingExceptionRequest } from '../../browser/blocking-exception-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Turns ad and tracker blocking back on for a site, and answers with the sites it is still off for.
 */
export const removeBlockingExceptionContract: InvokeContract<BlockingExceptionRequest, ReadonlyArray<string>> = {
  channel: IpcChannel.BrowserRemoveBlockingException,
  request: z.strictObject({ host: z.string().min(1).max(253) }),
  response: z.array(z.string().max(253)).max(10_000),
};
