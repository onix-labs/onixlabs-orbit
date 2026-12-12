import { copyTextRequestSchema } from '../../models/copy-text-request-schema';
import type { CopyTextRequest } from '../../models/copy-text-request';
import { doneSchema } from '../done-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Puts text on the clipboard. Orbit's own windows are refused the web clipboard, so it goes through
 * the main process.
 */
export const copyTextContract: InvokeContract<CopyTextRequest, boolean> = {
  channel: IpcChannel.AppCopyText,
  request: copyTextRequestSchema,
  response: doneSchema,
};
