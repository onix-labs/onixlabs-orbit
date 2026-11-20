import type { CalendarRequest } from '../../calendar/requests/calendar-request';
import { calendarRequestSchema } from '../../calendar/requests/calendar-request-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Removes one of Orbit's own calendars, or a subscription.
 */
export const calendarDeleteCalendarContract: InvokeContract<CalendarRequest, EmptyRequest> = {
  channel: IpcChannel.CalendarDeleteCalendar,
  request: calendarRequestSchema,
  response: emptyRequestSchema,
};
