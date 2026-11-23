import type { AttachmentProgress } from '../../mail/attachment-progress';
import { attachmentProgressSchema } from '../../mail/attachment-progress-schema';
import type { EventContract } from '../event-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Tells the window that asked how far an attachment being fetched has got.
 */
export const mailAttachmentProgressContract: EventContract<AttachmentProgress> = {
  channel: IpcChannel.MailAttachmentProgress,
  payload: attachmentProgressSchema,
};
