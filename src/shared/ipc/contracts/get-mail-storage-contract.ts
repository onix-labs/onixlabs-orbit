import type { MailStorage } from '../../mail/mail-storage';
import { mailStorageSchema } from '../../mail/mail-storage-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * How much downloaded mail is kept, and the limit.
 */
export const getMailStorageContract: InvokeContract<EmptyRequest, MailStorage> = {
  channel: IpcChannel.MailGetStorage,
  request: emptyRequestSchema,
  response: mailStorageSchema,
};
