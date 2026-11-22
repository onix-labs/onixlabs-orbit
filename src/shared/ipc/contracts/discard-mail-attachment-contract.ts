import type { StagedAttachmentRef } from '../../mail/staged-attachment-ref';
import { stagedAttachmentRefSchema } from '../../mail/staged-attachment-ref-schema';
import { doneSchema } from '../done-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Forgets a file the user took off a message before sending it.
 */
export const discardMailAttachmentContract: InvokeContract<StagedAttachmentRef, boolean> = {
  channel: IpcChannel.MailDiscardAttachment,
  request: stagedAttachmentRefSchema,
  response: doneSchema,
};
