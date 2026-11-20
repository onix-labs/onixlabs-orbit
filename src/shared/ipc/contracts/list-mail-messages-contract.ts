import type { ListMessagesRequest } from '../../mail/list-messages-request';
import { listMessagesRequestSchema } from '../../mail/list-messages-request-schema';
import { mailMessageSummariesSchema } from '../../mail/mail-message-summaries-schema';
import type { MailMessageSummary } from '../../mail/mail-message-summary';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Lists the newest messages in a folder, or in the unified inbox.
 */
export const listMailMessagesContract: InvokeContract<ListMessagesRequest, ReadonlyArray<MailMessageSummary>> = {
  channel: IpcChannel.MailListMessages,
  request: listMessagesRequestSchema,
  response: mailMessageSummariesSchema,
};
