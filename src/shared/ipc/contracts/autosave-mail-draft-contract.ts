import type { DraftSaveRequest } from '../../mail/draft-save-request';
import { draftSaveRequestSchema } from '../../mail/draft-save-request-schema';
import type { DraftSaveResult } from '../../mail/draft-save-result';
import { draftSaveResultSchema } from '../../mail/draft-save-result-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Saves a message being written: on this computer, then in the account's Drafts folder.
 */
export const autosaveMailDraftContract: InvokeContract<DraftSaveRequest, DraftSaveResult> = {
  channel: IpcChannel.MailAutosaveDraft,
  request: draftSaveRequestSchema,
  response: draftSaveResultSchema,
};
