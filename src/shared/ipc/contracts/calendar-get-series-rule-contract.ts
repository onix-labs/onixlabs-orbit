import type { EventRequest } from '../../calendar/requests/event-request';
import { eventRequestSchema } from '../../calendar/requests/event-request-schema';
import type { SeriesRuleResult } from '../../calendar/requests/series-rule-result';
import { seriesRuleResultSchema } from '../../calendar/requests/series-rule-result-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Fetches the repeat of the Outlook or Google series an occurrence belongs to, for the event
 * dialog to show and change.
 */
export const calendarGetSeriesRuleContract: InvokeContract<EventRequest, SeriesRuleResult> = {
  channel: IpcChannel.CalendarGetSeriesRule,
  request: eventRequestSchema,
  response: seriesRuleResultSchema,
};
