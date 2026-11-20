import type { CalendarSummary } from '../../calendar/models/calendar-summary';
import { calendarSummarySchema } from '../../calendar/models/calendar-summary-schema';
import type { SubscribeRequest } from '../../calendar/requests/subscribe-request';
import { subscribeRequestSchema } from '../../calendar/requests/subscribe-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Subscribes to a calendar published at a webcal or https address.
 */
export const calendarSubscribeContract: InvokeContract<SubscribeRequest, CalendarSummary> = {
  channel: IpcChannel.CalendarSubscribe,
  request: subscribeRequestSchema,
  response: calendarSummarySchema,
};
