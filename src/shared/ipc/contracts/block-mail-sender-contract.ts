import type { BlockSenderRequest } from '../../mail/mailbox-settings/block-sender-request';
import { blockSenderRequestSchema } from '../../mail/mailbox-settings/block-sender-request-schema';
import type { MailboxSettingsResult } from '../../mail/mailbox-settings/mailbox-settings-result';
import { mailboxSettingsResultSchema } from '../../mail/mailbox-settings/mailbox-settings-result-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Blocks a sender in one account with a rule at its service that bins their mail.
 */
export const blockMailSenderContract: InvokeContract<BlockSenderRequest, MailboxSettingsResult> = {
  channel: IpcChannel.MailBlockSender,
  request: blockSenderRequestSchema,
  response: mailboxSettingsResultSchema,
};
