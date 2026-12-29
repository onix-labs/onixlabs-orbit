import * as z from 'zod';

import type { BlockingExceptionRequest } from '../../browser/blocking-exception-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Blocks other sites' cookies on a site again, and answers with the sites they are still let
 * through on.
 */
export const removeCookieExceptionContract: InvokeContract<BlockingExceptionRequest, ReadonlyArray<string>> = {
  channel: IpcChannel.BrowserRemoveCookieException,
  request: z.strictObject({ host: z.string().min(1).max(253) }),
  response: z.array(z.string().max(253)).max(10_000),
};
