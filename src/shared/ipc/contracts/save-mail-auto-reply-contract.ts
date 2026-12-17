import type { SaveAutoReplyRequest } from '../../mail/mailbox-settings/save-auto-reply-request';
import { saveAutoReplyRequestSchema } from '../../mail/mailbox-settings/save-auto-reply-request-schema';
import type { MailboxSettingsResult } from '../../mail/mailbox-settings/mailbox-settings-result';
import { mailboxSettingsResultSchema } from '../../mail/mailbox-settings/mailbox-settings-result-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Turns an account’s out-of-office reply on or off, or changes it, at its service.
 */
export const saveMailAutoReplyContract: InvokeContract<SaveAutoReplyRequest, MailboxSettingsResult> = {
  channel: IpcChannel.MailSaveAutoReply,
  request: saveAutoReplyRequestSchema,
  response: mailboxSettingsResultSchema,
};
