import type { SearchEventsRequest } from '../../calendar/requests/search-events-request';
import { searchEventsRequestSchema } from '../../calendar/requests/search-events-request-schema';
import type { SearchEventsResult } from '../../calendar/requests/search-events-result';
import { searchEventsResultSchema } from '../../calendar/requests/search-events-result-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Searches the events kept on this computer, in every calendar that is switched on.
 */
export const calendarSearchEventsContract: InvokeContract<SearchEventsRequest, SearchEventsResult> = {
  channel: IpcChannel.CalendarSearchEvents,
  request: searchEventsRequestSchema,
  response: searchEventsResultSchema,
};
