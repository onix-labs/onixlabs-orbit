import type { StageAttachmentRequest } from '../../mail/stage-attachment-request';
import { stageAttachmentRequestSchema } from '../../mail/stage-attachment-request-schema';
import type { StagedAttachment } from '../../mail/staged-attachment';
import { stagedAttachmentSchema } from '../../mail/staged-attachment-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Hands the main process a file the user added to a message, as bytes, and answers its id.
 */
export const stageMailAttachmentContract: InvokeContract<StageAttachmentRequest, StagedAttachment> = {
  channel: IpcChannel.MailStageAttachment,
  request: stageAttachmentRequestSchema,
  response: stagedAttachmentSchema,
};
