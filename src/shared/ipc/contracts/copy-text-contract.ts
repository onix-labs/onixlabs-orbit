import { copiedSchema } from '../../models/copied-schema';
import { copyTextRequestSchema } from '../../models/copy-text-request-schema';
import type { CopyTextRequest } from '../../models/copy-text-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Puts text on the system clipboard. Orbit's own pages may not write to the clipboard themselves
 * (the app's session refuses every permission), so they ask the main process.
 */
export const copyTextContract: InvokeContract<CopyTextRequest, boolean> = {
  channel: IpcChannel.ShellCopyText,
  request: copyTextRequestSchema,
  response: copiedSchema,
};
