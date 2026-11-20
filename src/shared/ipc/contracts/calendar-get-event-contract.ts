import type { CalendarEvent } from '../../calendar/models/calendar-event';
import { calendarEventSchema } from '../../calendar/models/calendar-event-schema';
import type { EventRequest } from '../../calendar/requests/event-request';
import { eventRequestSchema } from '../../calendar/requests/event-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Reads one event in full, for the event dialog.
 */
export const calendarGetEventContract: InvokeContract<EventRequest, CalendarEvent> = {
  channel: IpcChannel.CalendarGetEvent,
  request: eventRequestSchema,
  response: calendarEventSchema,
};
