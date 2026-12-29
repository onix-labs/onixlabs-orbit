import * as z from 'zod';

import type { DroppedFile } from '../../browser/dropped-file';
import type { EmptyResponse } from '../empty-response';
import { emptyResponseSchema } from '../empty-response-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/** Longer than any path macOS allows. */
const longestPath: number = 4096;

/**
 * The user dropped a file on this window's tab strip: it opens in a new tab when it is a web page
 * (the main process checks the real file), and a notice says so when it isn't.
 */
export const openDroppedFileContract: InvokeContract<DroppedFile, EmptyResponse> = {
  channel: IpcChannel.BrowserOpenDroppedFile,
  request: z.strictObject({ path: z.string().min(1).max(longestPath) }),
  response: emptyResponseSchema,
};
