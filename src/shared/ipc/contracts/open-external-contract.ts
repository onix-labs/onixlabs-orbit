import { externalUrlRequestSchema } from '../../models/external-url-request-schema';
import type { ExternalUrlRequest } from '../../models/external-url-request';
import { openedSchema } from '../../models/opened-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Opens a link in the user's default browser. Answers `false` when the link was refused.
 */
export const openExternalContract: InvokeContract<ExternalUrlRequest, boolean> = {
  channel: IpcChannel.ShellOpenExternal,
  request: externalUrlRequestSchema,
  response: openedSchema,
};
