import type { SaveAttachmentRequest } from '../../calendar/files/save-attachment-request';
import { saveAttachmentRequestSchema } from '../../calendar/files/save-attachment-request-schema';
import type { SaveAttachmentResult } from '../../calendar/files/save-attachment-result';
import { saveAttachmentResultSchema } from '../../calendar/files/save-attachment-result-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Saves a copy of an event's attachment where the user chooses, marked as downloaded so the system
 * checks it before it runs.
 */
export const calendarSaveAttachmentContract: InvokeContract<SaveAttachmentRequest, SaveAttachmentResult> = {
  channel: IpcChannel.CalendarSaveAttachment,
  request: saveAttachmentRequestSchema,
  response: saveAttachmentResultSchema,
};
