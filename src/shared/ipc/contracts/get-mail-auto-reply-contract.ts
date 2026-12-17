import type { AccountRequest } from '../../accounts/account-request';
import { accountRequestSchema } from '../../accounts/account-request-schema';
import type { AutoReplyLoad } from '../../mail/mailbox-settings/auto-reply-load';
import { autoReplyLoadSchema } from '../../mail/mailbox-settings/auto-reply-load-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Reads an account’s out-of-office reply from its service.
 */
export const getMailAutoReplyContract: InvokeContract<AccountRequest, AutoReplyLoad> = {
  channel: IpcChannel.MailGetAutoReply,
  request: accountRequestSchema,
  response: autoReplyLoadSchema,
};
