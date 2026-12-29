import * as z from 'zod';

import type { RenameFolderRequest } from '../../mail/rename-folder-request';
import { renameFolderRequestSchema } from '../../mail/rename-folder-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Renames one of the user’s own folders.
 */
export const renameMailFolderContract: InvokeContract<RenameFolderRequest, boolean> = {
  channel: IpcChannel.MailRenameFolder,
  request: renameFolderRequestSchema,
  response: z.boolean(),
};
