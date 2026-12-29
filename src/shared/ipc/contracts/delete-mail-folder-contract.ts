import * as z from 'zod';

import type { MailFolderRef } from '../../mail/mail-folder-ref';
import { mailFolderRefSchema } from '../../mail/mail-folder-ref-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Deletes one of the user’s own folders, with the folders inside it.
 */
export const deleteMailFolderContract: InvokeContract<MailFolderRef, boolean> = {
  channel: IpcChannel.MailDeleteFolder,
  request: mailFolderRefSchema,
  response: z.boolean(),
};
