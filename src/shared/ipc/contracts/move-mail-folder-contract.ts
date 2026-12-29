import * as z from 'zod';

import type { MoveFolderRequest } from '../../mail/move-folder-request';
import { moveFolderRequestSchema } from '../../mail/move-folder-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Moves one of the user’s own folders inside another, or to the top level.
 */
export const moveMailFolderContract: InvokeContract<MoveFolderRequest, boolean> = {
  channel: IpcChannel.MailMoveFolder,
  request: moveFolderRequestSchema,
  response: z.boolean(),
};
