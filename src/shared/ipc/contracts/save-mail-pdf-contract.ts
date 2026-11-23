import type { SavedAttachment } from '../../mail/saved-attachment';
import { savedAttachmentSchema } from '../../mail/saved-attachment-schema';

import type { PrintRequest } from '../../mail/print-request';
import { printRequestSchema } from '../../mail/print-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Keeps a message as a PDF in the Downloads folder.
 */
export const saveMailPdfContract: InvokeContract<PrintRequest, SavedAttachment> = {
  channel: IpcChannel.MailSavePdf,
  request: printRequestSchema,
  response: savedAttachmentSchema,
};
