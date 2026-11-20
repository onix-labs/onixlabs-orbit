import type { DeleteEventRequest } from '../../calendar/requests/delete-event-request';
import { deleteEventRequestSchema } from '../../calendar/requests/delete-event-request-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Deletes an event, a series, or one occurrence.
 */
export const calendarDeleteEventContract: InvokeContract<DeleteEventRequest, EmptyRequest> = {
  channel: IpcChannel.CalendarDeleteEvent,
  request: deleteEventRequestSchema,
  response: emptyRequestSchema,
};
