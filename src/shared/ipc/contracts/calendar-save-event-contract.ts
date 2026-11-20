import type { CalendarEvent } from '../../calendar/models/calendar-event';
import { calendarEventSchema } from '../../calendar/models/calendar-event-schema';
import type { SaveEventRequest } from '../../calendar/requests/save-event-request';
import { saveEventRequestSchema } from '../../calendar/requests/save-event-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Creates or changes an event.
 */
export const calendarSaveEventContract: InvokeContract<SaveEventRequest, CalendarEvent> = {
  channel: IpcChannel.CalendarSaveEvent,
  request: saveEventRequestSchema,
  response: calendarEventSchema,
};
