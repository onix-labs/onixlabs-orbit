import type { AttachmentRequest } from '../../mail/attachment-request';
import { attachmentRequestSchema } from '../../mail/attachment-request-schema';
import type { SavedAttachment } from '../../mail/saved-attachment';
import { savedAttachmentSchema } from '../../mail/saved-attachment-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Saves an attachment to the Downloads folder.
 */
export const saveMailAttachmentContract: InvokeContract<AttachmentRequest, SavedAttachment> = {
  channel: IpcChannel.MailSaveAttachment,
  request: attachmentRequestSchema,
  response: savedAttachmentSchema,
};
