import type { CalendarSummary } from '../../calendar/models/calendar-summary';
import { calendarSummarySchema } from '../../calendar/models/calendar-summary-schema';
import type { UpdateCalendarRequest } from '../../calendar/requests/update-calendar-request';
import { updateCalendarRequestSchema } from '../../calendar/requests/update-calendar-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Renames, recolours, shows or hides a calendar.
 */
export const calendarUpdateCalendarContract: InvokeContract<UpdateCalendarRequest, CalendarSummary> = {
  channel: IpcChannel.CalendarUpdateCalendar,
  request: updateCalendarRequestSchema,
  response: calendarSummarySchema,
};
