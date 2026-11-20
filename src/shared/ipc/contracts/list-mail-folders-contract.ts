import type { MailFolder } from '../../mail/mail-folder';
import { mailFoldersSchema } from '../../mail/mail-folders-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Lists every account’s folders with their unread counts.
 */
export const listMailFoldersContract: InvokeContract<EmptyRequest, ReadonlyArray<MailFolder>> = {
  channel: IpcChannel.MailListFolders,
  request: emptyRequestSchema,
  response: mailFoldersSchema,
};
