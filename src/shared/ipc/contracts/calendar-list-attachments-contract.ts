import * as z from 'zod';

import type { EventAttachment } from '../../calendar/models/event-attachment';
import { eventAttachmentSchema } from '../../calendar/models/event-attachment-schema';
import type { EventRequest } from '../../calendar/requests/event-request';
import { eventRequestSchema } from '../../calendar/requests/event-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * The files attached to an event, asked of its account when the account keeps them apart (Outlook).
 */
export const calendarListAttachmentsContract: InvokeContract<EventRequest, ReadonlyArray<EventAttachment>> = {
  channel: IpcChannel.CalendarListAttachments,
  request: eventRequestSchema,
  response: z.array(eventAttachmentSchema).max(500),
};
