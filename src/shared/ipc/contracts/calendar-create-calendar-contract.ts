import type { CalendarSummary } from '../../calendar/models/calendar-summary';
import { calendarSummarySchema } from '../../calendar/models/calendar-summary-schema';
import type { CreateCalendarRequest } from '../../calendar/requests/create-calendar-request';
import { createCalendarRequestSchema } from '../../calendar/requests/create-calendar-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Makes a new calendar of Orbit's own.
 */
export const calendarCreateCalendarContract: InvokeContract<CreateCalendarRequest, CalendarSummary> = {
  channel: IpcChannel.CalendarCreateCalendar,
  request: createCalendarRequestSchema,
  response: calendarSummarySchema,
};
