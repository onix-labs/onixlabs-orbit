import type { AttachmentUsage } from '../../notes/attachment-usage';
import { attachmentUsageSchema } from '../../notes/attachment-usage-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * How many files the notes keep, and the room they take.
 */
export const attachmentUsageContract: InvokeContract<EmptyRequest, AttachmentUsage> = {
  channel: IpcChannel.NotesAttachmentUsage,
  request: emptyRequestSchema,
  response: attachmentUsageSchema,
};
