import type { SaveAsResult } from '../../mail/save-as-result';
import { saveAsResultSchema } from '../../mail/save-as-result-schema';
import type { AttachmentRequest } from '../../mail/attachment-request';
import { attachmentRequestSchema } from '../../mail/attachment-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Saves an attachment where the user chooses, in the system’s save dialog.
 */
export const saveMailAttachmentAsContract: InvokeContract<AttachmentRequest, SaveAsResult> = {
  channel: IpcChannel.MailSaveAttachmentAs,
  request: attachmentRequestSchema,
  response: saveAsResultSchema,
};
