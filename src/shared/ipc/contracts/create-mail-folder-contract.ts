import * as z from 'zod';

import type { CreateFolderRequest } from '../../mail/create-folder-request';
import { createFolderRequestSchema } from '../../mail/create-folder-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Makes a folder in an account, at the top level or inside one of the user’s own.
 */
export const createMailFolderContract: InvokeContract<CreateFolderRequest, boolean> = {
  channel: IpcChannel.MailCreateFolder,
  request: createFolderRequestSchema,
  response: z.boolean(),
};
