import type { SearchEventsRequest } from '../../calendar/requests/search-events-request';
import { searchEventsRequestSchema } from '../../calendar/requests/search-events-request-schema';
import type { SearchEventsResult } from '../../calendar/requests/search-events-result';
import { searchEventsResultSchema } from '../../calendar/requests/search-events-result-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Asks the accounts' servers for the events beyond what this computer keeps, in every calendar
 * that is switched on. What it finds is not kept, and its ids name nothing stored.
 */
export const calendarSearchAccountsContract: InvokeContract<SearchEventsRequest, SearchEventsResult> = {
  channel: IpcChannel.CalendarSearchAccounts,
  request: searchEventsRequestSchema,
  response: searchEventsResultSchema,
};
