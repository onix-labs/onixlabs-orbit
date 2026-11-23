import type { FolderActionRequest } from '../../mail/folder-action-request';
import { folderActionRequestSchema } from '../../mail/folder-action-request-schema';
import type { FolderActionResult } from '../../mail/folder-action-result';
import { folderActionResultSchema } from '../../mail/folder-action-result-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Does one thing to every message in a folder: marks them all read, or empties Deleted Items or Junk.
 */
export const applyToMailFolderContract: InvokeContract<FolderActionRequest, FolderActionResult> = {
  channel: IpcChannel.MailApplyToFolder,
  request: folderActionRequestSchema,
  response: folderActionResultSchema,
};
