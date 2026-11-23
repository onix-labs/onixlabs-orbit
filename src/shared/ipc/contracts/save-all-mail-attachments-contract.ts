import type { SavedAttachments } from '../../mail/saved-attachments';
import { savedAttachmentsSchema } from '../../mail/saved-attachments-schema';
import type { MessageRef } from '../../mail/message-ref';
import { messageRefSchema } from '../../mail/message-ref-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Saves every file attached to a message to Downloads.
 */
export const saveAllMailAttachmentsContract: InvokeContract<MessageRef, SavedAttachments> = {
  channel: IpcChannel.MailSaveAllAttachments,
  request: messageRefSchema,
  response: savedAttachmentsSchema,
};
