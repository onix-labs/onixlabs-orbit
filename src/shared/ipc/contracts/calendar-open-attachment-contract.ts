import type { AttachmentRequest } from '../../calendar/requests/attachment-request';
import { attachmentRequestSchema } from '../../calendar/requests/attachment-request-schema';
import type { OpenAttachmentResult } from '../../calendar/requests/open-attachment-result';
import { openAttachmentResultSchema } from '../../calendar/requests/open-attachment-result-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Opens an event's attachment: a PDF in Orbit's sandboxed PDF window, anything else that is safe
 * in its default app. Programs and scripts are never opened.
 */
export const calendarOpenAttachmentContract: InvokeContract<AttachmentRequest, OpenAttachmentResult> = {
  channel: IpcChannel.CalendarOpenAttachment,
  request: attachmentRequestSchema,
  response: openAttachmentResultSchema,
};
