import type { SearchMailRequest } from '../../mail/search-mail-request';
import { searchMailRequestSchema } from '../../mail/search-mail-request-schema';
import type { ServerSearchResult } from '../../mail/server-search-result';
import { serverSearchResultSchema } from '../../mail/server-search-result-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Searches the accounts themselves, for mail older than what is kept here.
 */
export const searchMailServerContract: InvokeContract<SearchMailRequest, ServerSearchResult> = {
  channel: IpcChannel.MailSearchServer,
  request: searchMailRequestSchema,
  response: serverSearchResultSchema,
};
