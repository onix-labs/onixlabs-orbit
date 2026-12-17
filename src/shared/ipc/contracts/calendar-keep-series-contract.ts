import type { EventRequest } from '../../calendar/requests/event-request';
import { eventRequestSchema } from '../../calendar/requests/event-request-schema';
import type { KeptSeriesResult } from '../../calendar/requests/kept-series-result';
import { keptSeriesResultSchema } from '../../calendar/requests/kept-series-result-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Keeps the series an event belongs to as it is, before a change that ⌘Z may take back.
 */
export const calendarKeepSeriesContract: InvokeContract<EventRequest, KeptSeriesResult> = {
  channel: IpcChannel.CalendarKeepSeries,
  request: eventRequestSchema,
  response: keptSeriesResultSchema,
};
