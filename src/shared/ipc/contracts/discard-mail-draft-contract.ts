import type { DraftRef } from '../../mail/draft-ref';
import { draftRefSchema } from '../../mail/draft-ref-schema';
import { doneSchema } from '../done-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Throws away a message being written, here and in the account's Drafts folder.
 */
export const discardMailDraftContract: InvokeContract<DraftRef, boolean> = {
  channel: IpcChannel.MailDiscardDraft,
  request: draftRefSchema,
  response: doneSchema,
};
