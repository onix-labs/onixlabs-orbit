import { mailMessageSummariesSchema } from '../../mail/mail-message-summaries-schema';
import type { MailMessageSummary } from '../../mail/mail-message-summary';
import type { SearchMailRequest } from '../../mail/search-mail-request';
import { searchMailRequestSchema } from '../../mail/search-mail-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Searches the mail Orbit keeps on the computer.
 */
export const searchMailContract: InvokeContract<SearchMailRequest, ReadonlyArray<MailMessageSummary>> = {
  channel: IpcChannel.MailSearch,
  request: searchMailRequestSchema,
  response: mailMessageSummariesSchema,
};
